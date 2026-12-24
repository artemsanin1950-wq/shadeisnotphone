import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { defineTool, ToolArgsError } from '@deepseek-ai/dsh-tools';

const require = createRequire(import.meta.url);
const adb = require('../src/core/adb.js');
const { findBinaries } = require('../src/core/binaries.js');

export const name = 'shadeisnotphone-phone-tools';
export const inject = ['tools'];

const TEXT_OUTPUT = {
  schema: { type: 'string' },
  render: (_args, value) => [{ type: 'text', text: value }],
};

function requireBins() {
  const bins = findBinaries();
  if (!bins.found) {
    throw new Error('scrcpy/adb not found. Install shadeisnotphone, run its setup, or set SCRCPY_DIR.');
  }
  return bins;
}

async function resolveSerial(serial) {
  const bins = requireBins();
  const devices = await adb.listDevices(bins.adb);
  const live = devices.filter((d) => d.state === 'device');
  if (serial) {
    if (!live.some((d) => d.serial === serial)) {
      throw new ToolArgsError(['No online device with serial ' + serial + '. Call phone_status to see available serials.']);
    }
    return { adb: bins.adb, serial };
  }
  if (!live.length) {
    const unauthorized = devices.find((d) => d.state === 'unauthorized');
    throw new Error(unauthorized
      ? 'The phone is unauthorized. Confirm the USB debugging prompt on its screen first.'
      : 'No Android device is connected. Enable USB debugging and plug it in, or connect over Wi-Fi.');
  }
  const usb = live.find((d) => d.type === 'usb');
  return { adb: bins.adb, serial: (usb || live[0]).serial };
}

function pngSize(buf) {
  if (buf.length >= 24) return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  return null;
}

export function apply(ctx) {
  ctx.tools.register(defineTool({
    name: 'phone_status',
    description: 'List Android devices available to shadeisnotphone (serial, transport, state, Android version, battery) and report whether the scrcpy/adb binaries were found. Call this first to obtain a serial or to check whether a phone is connected.',
    parameters: {},
    output: TEXT_OUTPUT,
    async execute() {
      const bins = findBinaries();
      const devices = bins.found ? await adb.listDevices(bins.adb) : [];
      const out = [];
      for (const d of devices) {
        let details = null;
        if (d.state === 'device') {
          try { details = await adb.getDeviceDetails(bins.adb, d.serial); } catch {}
        }
        out.push({ serial: d.serial, transport: d.type, state: d.state, model: (details && details.model) || d.model, android: details && details.android, battery: details && details.battery });
      }
      return JSON.stringify({ binaries: { found: bins.found, dir: bins.found ? bins.dir : null }, devices: out }, null, 2);
    },
  }));

  ctx.tools.register(defineTool({
    name: 'phone_screenshot',
    description: 'Capture the Android phone screen as a PNG and return its absolute path and pixel size. Use read_image on the returned path to look at the screenshot.',
    parameters: {
      serial: { type: 'string', description: 'Device serial from phone_status. Optional; USB is preferred when omitted.' },
    },
    output: TEXT_OUTPUT,
    async execute(args) {
      const { adb: adbPath, serial } = await resolveSerial(args.serial);
      const buf = await adb.getScreenshotBuffer(adbPath, serial);
      const dir = path.join(os.tmpdir(), 'shadeisnotphone');
      fs.mkdirSync(dir, { recursive: true });
      const file = path.join(dir, 'phone-' + new Date().toISOString().replace(/[:.]/g, '-') + '.png');
      fs.writeFileSync(file, buf);
      const size = pngSize(buf);
      return 'Screenshot saved: ' + file + '\n' + (size ? size.width + 'x' + size.height + ', ' : '') + buf.length + ' bytes\nDevice: ' + serial;
    },
  }));

  ctx.tools.register(defineTool({
    name: 'phone_tap',
    description: 'Tap the screen of the Android phone at pixel coordinates in its current orientation. Coordinates use the phone resolution reported by a screenshot (for example 1080x2340).',
    parameters: {
      x: { type: 'number', required: true, description: 'Horizontal pixel coordinate from the left edge.' },
      y: { type: 'number', required: true, description: 'Vertical pixel coordinate from the top edge.' },
      serial: { type: 'string', description: 'Device serial from phone_status. Optional.' },
    },
    output: TEXT_OUTPUT,
    async execute(args) {
      if (!Number.isFinite(args.x) || !Number.isFinite(args.y)) throw new ToolArgsError(['x and y must be numbers']);
      const { adb: adbPath, serial } = await resolveSerial(args.serial);
      const r = await adb.runAdb(adbPath, ['-s', serial, 'shell', 'input', 'tap', String(Math.round(args.x)), String(Math.round(args.y))]);
      if (!r.ok) throw new Error('adb input tap failed: ' + (r.stderr || r.stdout || 'unknown error').trim());
      return 'Tapped (' + Math.round(args.x) + ', ' + Math.round(args.y) + ') on ' + serial + '.';
    },
  }));

  ctx.tools.register(defineTool({
    name: 'phone_swipe',
    description: 'Swipe the Android phone screen from one pixel coordinate to another. Use a longer duration for careful drags; a short one for a flick.',
    parameters: {
      x1: { type: 'number', required: true, description: 'Start X in pixels.' },
      y1: { type: 'number', required: true, description: 'Start Y in pixels.' },
      x2: { type: 'number', required: true, description: 'End X in pixels.' },
      y2: { type: 'number', required: true, description: 'End Y in pixels.' },
      duration_ms: { type: 'number', description: 'Swipe duration in milliseconds (default 300).' },
      serial: { type: 'string', description: 'Device serial from phone_status. Optional.' },
    },
    output: TEXT_OUTPUT,
    async execute(args) {
      const nums = [args.x1, args.y1, args.x2, args.y2];
      if (nums.some((n) => !Number.isFinite(n))) throw new ToolArgsError(['x1, y1, x2 and y2 must be numbers']);
      const duration = Number.isFinite(args.duration_ms) ? Math.max(1, Math.round(args.duration_ms)) : 300;
      const { adb: adbPath, serial } = await resolveSerial(args.serial);
      const r = await adb.runAdb(adbPath, ['-s', serial, 'shell', 'input', 'swipe', ...nums.map((n) => String(Math.round(n))), String(duration)]);
      if (!r.ok) throw new Error('adb input swipe failed: ' + (r.stderr || r.stdout || 'unknown error').trim());
      return 'Swiped (' + nums.map((n) => Math.round(n)).join(', ') + ') over ' + duration + ' ms on ' + serial + '.';
    },
  }));

  ctx.tools.register(defineTool({
    name: 'phone_open',
    description: 'Open something on the Android phone. Pass a full URL (including https://) to open it in the phone browser, or an Android package name such as com.android.settings to launch that app.',
    parameters: {
      target: { type: 'string', required: true, description: 'Full URL (https://...) or Android package name (com.example.app).' },
      serial: { type: 'string', description: 'Device serial from phone_status. Optional.' },
    },
    output: TEXT_OUTPUT,
    async execute(args) {
      const target = String(args.target || '').trim();
      if (!target) throw new ToolArgsError(['target must be a non-empty URL or package name']);
      const { adb: adbPath, serial } = await resolveSerial(args.serial);
      const looksLikeUrl = /^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('www.') || target.includes('/');
      if (looksLikeUrl) {
        const r = await adb.openUrl(adbPath, serial, target);
        if (!r.ok) throw new Error('Could not open URL: ' + (r.message || '').slice(0, 500));
        return 'Opened URL on ' + serial + ': ' + r.url;
      }
      const r = await adb.launchApp(adbPath, serial, target);
      if (!r.ok) throw new Error('Could not launch app ' + target + ': ' + (r.message || '').slice(0, 500));
      return 'Launched ' + target + ' on ' + serial + '.';
    },
  }));
}
