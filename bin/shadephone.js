#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const adb = require('../src/core/adb');
const { buildScrcpyArgs, PRESETS } = require('../src/core/presets');
const { findBinaries, appDataDir } = require('../src/core/binaries');
const { downloadScrcpy, SCRCPY_VERSION } = require('../src/core/download');
const pkg = require('../package.json');

const HELP = [
  'ShadePhone CLI ' + pkg.version + ' — Android на ПК через scrcpy ' + SCRCPY_VERSION,
  '',
  'Устройства и связь:',
  '  shadephone devices                         показать подключения (USB / Wi‑Fi)',
  '  shadephone wifi connect                    поднять Wi‑Fi: mDNS или adb tcpip 5555',
  '  shadephone wifi pair <ip:port> <code>      сопрячь по коду из «Отладки по Wi‑Fi»',
  '  shadephone wifi disconnect                 отключить Wi‑Fi подключения',
  '',
  'Экран и управление:',
  '  shadephone mirror [опции]                  запустить зеркало scrcpy',
  '      --preset turbo|balanced|quality  --serial ID  --fps N  --bitrate 12M',
  '      --max-size 1280  --no-audio  --turn-screen-off  --window-title "..."',
  '      --keyboard uhid|sdk                режим ввода (uhid — кириллица, sdk — только ASCII)',
  '  shadephone screenshot [file.png]           снимок экрана телефона',
  '  shadephone open <url>                      открыть ссылку в телефоне',
  '  shadephone app <package>                   запустить приложение на телефоне',
  '  shadephone install <path.apk>              установить APK',
  '  shadephone tap <x> <y>                     тап по экрану телефона',
  '  shadephone swipe <x1> <y1> <x2> <y2> [ms]  свайп',
  '',
  'Служебное:',
  '  shadephone doctor                          проверить adb/scrcpy и устройства',
  '  shadephone setup [--dest <dir>]            скачать scrcpy ' + SCRCPY_VERSION + ' в папку ShadePhone',
  '',
  'Переменные окружения: SCRCPY_DIR, SHADEPHONE_HOME, SHADEPHONE_MIRROR',
].join('\n');

function out(msg) { process.stdout.write(String(msg) + '\n'); }
function fail(msg) { process.stderr.write(String(msg) + '\n'); process.exitCode = 1; }

function parseArgv(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--') { positional.push(...argv.slice(i + 1)); break; }
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      if (eq !== -1) { flags[a.slice(2, eq)] = a.slice(eq + 1); continue; }
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('-')) { flags[key] = next; i++; }
      else flags[key] = true;
      continue;
    }
    positional.push(a);
  }
  return { positional, flags };
}

function requireBins() {
  const b = findBinaries();
  if (!b.found) {
    fail('scrcpy/adb не найдены. Запусти: node bin/shadephone.js setup  (или задай SCRCPY_DIR).');
    process.exit(1);
  }
  return b;
}

async function pickSerial(adbPath, flags) {
  const devices = await adb.listDevices(adbPath);
  const live = devices.filter((d) => d.state === 'device');
  if (flags.serial) {
    const hit = devices.find((d) => d.serial === flags.serial);
    if (!hit) throw new Error('Устройство не найдено: ' + flags.serial + '. Смотри: shadephone devices');
    if (hit.state !== 'device') throw new Error('Устройство ' + hit.serial + ' в состоянии ' + hit.state + '.');
    return hit.serial;
  }
  if (!live.length) {
    const unauthorized = devices.find((d) => d.state === 'unauthorized');
    if (unauthorized) throw new Error('Телефон ' + unauthorized.serial + ' не авторизован — подтверди отладку по USB на телефоне.');
    throw new Error('Нет подключённых устройств. Воткни USB‑кабель или выполни: shadephone wifi connect');
  }
  if (live.length === 1) return live[0].serial;
  const wired = live.filter((d) => d.type === 'usb');
  if (wired.length === 1) return wired[0].serial;
  throw new Error('Несколько устройств: укажи --serial <id>. Список: shadephone devices');
}

async function cmdDevices(bins) {
  const devices = await adb.listDevices(bins.adb);
  if (!devices.length) { out('Подключённых устройств нет.'); return; }
  for (const d of devices) {
    const flag = d.state === 'device' ? '●' : '○';
    out(flag + ' ' + (d.type === 'wifi' ? 'Wi‑Fi' : 'USB  ') + '  ' + (d.model || '—') + '  ' + d.serial + '  [' + d.state + ']');
  }
}

async function cmdDoctor(bins) {
  if (!bins.found) out('scrcpy: НЕ НАЙДЕН. Запусти: shadephone setup');
  else out('scrcpy: ' + bins.scrcpy + '\nadb:    ' + bins.adb);
  if (bins.found) {
    const v = await adb.runAdb(bins.scrcpy, ['--version'], { timeout: 8000 }).catch(() => null);
    if (v && v.ok) out(v.stdout.split(/\r?\n/)[0]);
    const av = await adb.runAdb(bins.adb, ['version'], { timeout: 8000 });
    if (av.ok) out(av.stdout.split(/\r?\n/)[0]);
    const devices = await adb.listDevices(bins.adb);
    out('Устройств: ' + devices.length);
    for (const d of devices) out('  ' + d.serial + '  ' + d.type + '  ' + d.state + '  ' + (d.model || ''));
  }
}

async function cmdSetup(flags) {
  const destDir = typeof flags.dest === 'string' ? path.resolve(flags.dest) : path.join(appDataDir(), 'scrcpy');
  out('Скачиваю scrcpy ' + SCRCPY_VERSION + ' → ' + destDir);
  let lastPercent = -1;
  const dest = await downloadScrcpy({
    destDir,
    onProgress: (p) => {
      if (p.phase === 'download') {
        const pct = p.percent || 0;
        if (pct !== lastPercent) { lastPercent = pct; out('  ' + pct + '%'); }
      } else if (p.phase === 'extract') out('  распаковка...');
    },
  });
  out('Готово: ' + dest.dir);
}

async function main() {
  const { positional, flags } = parseArgv(process.argv.slice(2));
  const cmd = positional[0];

  if (!cmd || cmd === 'help' || flags.help || flags.h) { out(HELP); return; }
  if (cmd === '--version' || cmd === '-v' || flags.version) { out(pkg.version); return; }

  if (cmd === 'setup') return cmdSetup(flags);

  if (cmd === 'doctor') return cmdDoctor(findBinaries());

  const bins = requireBins();

  if (cmd === 'devices') return cmdDevices(bins);

  if (cmd === 'mirror') {
    const serial = await pickSerial(bins.adb, flags);
    const args = buildScrcpyArgs({
      serial,
      preset: flags.preset || 'balanced',
      maxFps: flags.fps !== undefined ? Number(flags.fps) : undefined,
      videoBitRate: flags.bitrate !== undefined ? String(flags.bitrate) : undefined,
      maxSize: flags['max-size'] !== undefined ? Number(flags['max-size']) : undefined,
      audio: !flags['no-audio'],
      keyboardMode: flags.keyboard || 'uhid',
      stayAwake: !flags['no-stay-awake'],
      turnScreenOff: Boolean(flags['turn-screen-off']),
      windowTitle: flags['window-title'] || 'ShadePhone',
    });
    out('scrcpy ' + args.join(' '));
    const child = spawn(bins.scrcpy, args, { stdio: 'inherit', windowsHide: false });
    child.on('error', (err) => { fail(err.message); });
    await new Promise((resolve) => child.on('exit', (code) => { process.exitCode = code == null ? 0 : code; resolve(); }));
    return;
  }

  if (cmd === 'wifi') {
    const sub = positional[1];
    if (sub === 'connect') {
      const r = await adb.connectWifi(bins.adb);
      if (r.ok) out(r.message || ('Подключено: ' + r.address)); else fail(r.message + (r.detail ? '\n' + r.detail : ''));
      outputOk(r.ok); return;
    }
    if (sub === 'pair') {
      const address = positional[2], code = positional[3];
      if (!address || !code) return fail('Использование: shadephone wifi pair <ip:port> <code>');
      const r = await adb.pairDevice(bins.adb, address, code);
      out(r.message);
      if (!r.ok) { process.exitCode = 1; return; }
      const c = await adb.connectWifi(bins.adb);
      if (c.ok) out(c.message || ('Подключено: ' + c.address)); else out(c.message);
      return;
    }
    if (sub === 'disconnect') { const r = await adb.disconnectWifi(bins.adb); out(r.message); return; }
    return fail('Неизвестная подкоманда wifi. Смотри: shadephone help');
  }

  if (cmd === 'screenshot') {
    const serial = await pickSerial(bins.adb, flags);
    const buf = await adb.getScreenshotBuffer(bins.adb, serial);
    const file = positional[1] ? path.resolve(positional[1]) : path.join(process.cwd(), 'shadephone-' + new Date().toISOString().replace(/[:.]/g, '-') + '.png');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, buf);
    out(file + '  (' + buf.length + ' байт)');
    return;
  }

  if (cmd === 'open') {
    if (!positional[1]) return fail('Использование: shadephone open <url>');
    const serial = await pickSerial(bins.adb, flags);
    const r = await adb.openUrl(bins.adb, serial, positional[1]);
    out(r.message); outputOk(r.ok); return;
  }

  if (cmd === 'app') {
    if (!positional[1]) return fail('Использование: shadephone app <package>');
    const serial = await pickSerial(bins.adb, flags);
    const r = await adb.launchApp(bins.adb, serial, positional[1]);
    out(r.message); outputOk(r.ok); return;
  }

  if (cmd === 'install') {
    if (!positional[1]) return fail('Использование: shadephone install <path.apk>');
    const serial = await pickSerial(bins.adb, flags);
    const r = await adb.installApk(bins.adb, serial, path.resolve(positional[1]));
    out(r.message); outputOk(r.ok); return;
  }

  if (cmd === 'tap') {
    const x = Number(positional[1]), y = Number(positional[2]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return fail('Использование: shadephone tap <x> <y>');
    const serial = await pickSerial(bins.adb, flags);
    const r = await adb.runAdb(bins.adb, ['-s', serial, 'shell', 'input', 'tap', String(x), String(y)]);
    outputOk(r.ok); return;
  }

  if (cmd === 'swipe') {
    const nums = positional.slice(1, 5).map(Number);
    if (nums.length < 4 || nums.some((n) => !Number.isFinite(n))) return fail('Использование: shadephone swipe <x1> <y1> <x2> <y2> [ms]');
    const duration = positional[5] && Number.isFinite(Number(positional[5])) ? Number(positional[5]) : 300;
    const serial = await pickSerial(bins.adb, flags);
    const r = await adb.runAdb(bins.adb, ['-s', serial, 'shell', 'input', 'swipe', ...nums.map(String), String(duration)]);
    outputOk(r.ok); return;
  }

  fail('Неизвестная команда: ' + cmd + '. Смотри: shadephone help');
}

function outputOk(ok) { if (!ok) process.exitCode = 1; }

main().catch((err) => {
  fail(err && err.message ? err.message : String(err));
});