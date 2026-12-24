'use strict';

const { execFile } = require('node:child_process');

const DEFAULT_TIMEOUT = 20000;

function runAdb(adb, args, opts = {}) {
  return new Promise((resolve) => {
    execFile(adb, args, {
      windowsHide: true,
      timeout: opts.timeout || DEFAULT_TIMEOUT,
      maxBuffer: 32 * 1024 * 1024,
      encoding: 'utf8',
    }, (err, stdout, stderr) => {
      if (err) {
        resolve({
          ok: false,
          code: typeof err.code === 'number' ? err.code : 1,
          stdout: stdout || '',
          stderr: ((stderr || '') + (err.killed ? '\n[timeout]' : '')).trim(),
        });
      } else {
        resolve({ ok: true, code: 0, stdout: stdout || '', stderr: (stderr || '').trim() });
      }
    });
  });
}

function rawAdb(adb, args, opts = {}) {
  return new Promise((resolve, reject) => {
    execFile(adb, args, {
      windowsHide: true,
      timeout: opts.timeout || 30000,
      maxBuffer: 64 * 1024 * 1024,
      encoding: 'buffer',
    }, (err, stdout, stderr) => {
      if (err) {
        reject(new Error('adb ' + args.join(' ') + ': ' + ((stderr && stderr.toString()) || err.message)));
      } else {
        resolve(stdout);
      }
    });
  });
}

function parseAdbDevices(text) {
  const out = [];
  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (/^List of devices/i.test(line)) continue;
    if (line.startsWith('*')) continue;
    const m = line.match(/^(\S+)\s+(\S+)(?:\s+(.*))?$/);
    if (!m) continue;
    const serial = m[1];
    const state = m[2];
    if (!/^(device|offline|unauthorized|authorizing|bootloader|recovery|sideload|host)$/.test(state)) continue;
    const extra = m[3] || '';
    const props = {};
    for (const mm of extra.matchAll(/(\w+):(\S+)/g)) props[mm[1]] = mm[2];
    const isWifi = /^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(serial) || /^\[[0-9a-fA-F:]+\]:\d+$/.test(serial);
    out.push({
      serial,
      state,
      type: isWifi ? 'wifi' : 'usb',
      model: props.model ? props.model.replace(/_/g, ' ') : null,
      product: props.product || null,
      device: props.device || null,
      transportId: props.transport_id ? Number(props.transport_id) : null,
    });
  }
  return out;
}

function parseMdnsServices(text) {
  const addrs = [];
  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line.includes('_adb-tls-connect._tcp')) continue;
    const parts = line.split(/\s+/);
    const addr = parts[parts.length - 1];
    if (addr.includes(':') && !addr.includes('_')) addrs.push(addr);
  }
  return Array.from(new Set(addrs));
}

function parseWifiIp(text) {
  const lines = String(text || '').split(/\r?\n/);
  for (const line of lines) {
    const src = line.match(/\bsrc\s+(\d{1,3}(?:\.\d{1,3}){3})/);
    if (src) return src[1];
  }
  for (const line of lines) {
    const inet = line.match(/\binet\s+(\d{1,3}(?:\.\d{1,3}){3})\//);
    if (inet) return inet[1];
  }
  return null;
}

async function listDevices(adb) {
  const r = await runAdb(adb, ['devices', '-l'], { timeout: 15000 });
  if (!r.ok) return [];
  return parseAdbDevices(r.stdout);
}

async function getDeviceDetails(adb, serial) {
  const prop = (name) => runAdb(adb, ['-s', serial, 'shell', 'getprop', name], { timeout: 8000 });
  const [model, android, battery] = await Promise.all([
    prop('ro.product.model'),
    prop('ro.build.version.release'),
    runAdb(adb, ['-s', serial, 'shell', 'dumpsys', 'battery'], { timeout: 8000 }),
  ]);
  let level = null;
  const lm = battery.stdout.match(/level:\s*(\d+)/);
  if (lm) level = Number(lm[1]);
  return {
    model: model.stdout.trim() || null,
    android: android.stdout.trim() || null,
    battery: level,
  };
}

async function getWifiIp(adb, serial) {
  const route = await runAdb(adb, ['-s', serial, 'shell', 'ip', 'route'], { timeout: 8000 });
  const fromRoute = parseWifiIp(route.stdout);
  if (fromRoute) return fromRoute;
  const addr = await runAdb(adb, ['-s', serial, 'shell', 'ip', '-f', 'inet', 'addr', 'show', 'wlan0'], { timeout: 8000 });
  return parseWifiIp(addr.stdout);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function connectWifi(adb) {
  const devices = await listDevices(adb);
  const liveWifi = devices.find((d) => d.type === 'wifi' && d.state === 'device');
  if (liveWifi) {
    return { ok: true, already: true, address: liveWifi.serial, message: 'Wi‑Fi уже подключён: ' + liveWifi.serial };
  }

  const errors = [];
  const mdns = await runAdb(adb, ['mdns', 'services'], { timeout: 8000 });
  for (const addr of parseMdnsServices(mdns.stdout)) {
    const c = await runAdb(adb, ['connect', addr], { timeout: 12000 });
    const text = (c.stdout + '\n' + c.stderr).trim();
    if (/\bconnected to\b/i.test(text) && !/failed|refused|unable|cannot/i.test(text)) {
      await sleep(400);
      const check = await listDevices(adb);
      if (check.some((d) => d.serial === addr && d.state === 'device')) {
        return { ok: true, address: addr, via: 'mdns', message: text };
      }
    }
    errors.push(text);
  }

  const usb = devices.find((d) => d.type === 'usb' && d.state === 'device');
  if (!usb) {
    return {
      ok: false,
      error: 'no_device',
      message: 'Телефон не найден. Воткни USB‑кабель или включи «Отладку по беспроводной сети» на телефоне.',
      detail: errors.join('\n'),
    };
  }

  const ip = await getWifiIp(adb, usb.serial);
  if (!ip) {
    return { ok: false, error: 'no_ip', message: 'Телефон на USB, но Wi‑Fi IP не виден. Включи Wi‑Fi на телефоне.' };
  }

  const tcpip = await runAdb(adb, ['-s', usb.serial, 'tcpip', '5555'], { timeout: 10000 });
  if (!tcpip.ok) {
    return { ok: false, error: 'tcpip_failed', message: (tcpip.stdout + '\n' + tcpip.stderr).trim() || 'adb tcpip не сработал' };
  }
  await sleep(1500);
  const addr = ip + ':5555';
  const c = await runAdb(adb, ['connect', addr], { timeout: 12000 });
  const text = (c.stdout + '\n' + c.stderr).trim();
  if (/\bconnected to\b/i.test(text) && !/failed|refused|unable|cannot/i.test(text)) {
    return { ok: true, address: addr, via: 'tcpip', message: text };
  }
  return { ok: false, error: 'connect_failed', message: text || 'adb connect не смог подключиться', detail: errors.join('\n') };
}

async function pairDevice(adb, address, code) {
  const r = await runAdb(adb, ['pair', String(address).trim(), String(code).trim()], { timeout: 30000 });
  const text = (r.stdout + '\n' + r.stderr).trim();
  if (/Successfully paired/i.test(text)) return { ok: true, message: text };
  return { ok: false, error: 'pair_failed', message: text || 'Не удалось сопрячь устройство' };
}

async function disconnectWifi(adb) {
  const devices = await listDevices(adb);
  const wifis = devices.filter((d) => d.type === 'wifi');
  if (!wifis.length) return { ok: true, message: 'Wi‑Fi подключений не было' };
  const messages = [];
  for (const d of wifis) {
    const r = await runAdb(adb, ['disconnect', d.serial], { timeout: 8000 });
    messages.push((r.stdout + ' ' + r.stderr).trim());
  }
  return { ok: true, message: messages.join('\n') || 'Wi‑Fi отключён' };
}

async function getScreenshotBuffer(adb, serial) {
  let buf = await rawAdb(adb, ['-s', serial, 'exec-out', 'screencap', '-p']);
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (!buf.subarray(0, 8).equals(signature)) {
    const fixed = Buffer.from(buf.toString('latin1').replace(/\r\n/g, '\n'), 'latin1');
    if (fixed.subarray(0, 8).equals(signature)) buf = fixed;
  }
  if (!buf.subarray(0, 8).equals(signature)) throw new Error('screencap вернул не PNG (' + buf.length + ' байт)');
  return buf;
}

function normalizeUrl(url) {
  const u = String(url || '').trim();
  return /^[a-z][a-z0-9+.-]*:/i.test(u) ? u : 'https://' + u;
}

async function openUrl(adb, serial, url) {
  const target = normalizeUrl(url);
  const r = await runAdb(adb, ['-s', serial, 'shell', 'am', 'start', '-a', 'android.intent.action.VIEW', '-d', target], { timeout: 20000 });
  const text = (r.stdout + '\n' + r.stderr).trim();
  return { ok: r.ok && !/^Error/im.test(text), message: text, url: target };
}

async function launchApp(adb, serial, pkg) {
  const r = await runAdb(adb, ['-s', serial, 'shell', 'monkey', '-p', String(pkg).trim(), '-c', 'android.intent.category.LAUNCHER', '1'], { timeout: 20000 });
  const text = (r.stdout + '\n' + r.stderr).trim();
  return { ok: /Events injected:\s*1/i.test(text), message: text };
}

async function installApk(adb, serial, apkPath) {
  const r = await runAdb(adb, ['-s', serial, 'install', '-r', apkPath], { timeout: 180000 });
  const text = (r.stdout + '\n' + r.stderr).trim();
  return { ok: /Success/i.test(text), message: text };
}

module.exports = {
  runAdb,
  parseAdbDevices,
  parseMdnsServices,
  parseWifiIp,
  listDevices,
  getDeviceDetails,
  getWifiIp,
  connectWifi,
  pairDevice,
  disconnectWifi,
  getScreenshotBuffer,
  normalizeUrl,
  openUrl,
  launchApp,
  installApk,
};
