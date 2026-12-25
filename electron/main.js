'use strict';

const path = require('node:path');
const fs = require('node:fs');
const { spawn, execFile, execFileSync } = require('node:child_process');
const { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, dialog, shell, globalShortcut, session, desktopCapturer, clipboard } = require('electron');
const adb = require('../src/core/adb');
const { buildScrcpyArgs, PRESETS } = require('../src/core/presets');
const { loadSettings, saveSettings, normalizeSettings } = require('../src/core/settings');
const { findBinaries, appDataDir, looksLikeScrcpyDir } = require('../src/core/binaries');
const { downloadScrcpy, SCRCPY_VERSION } = require('../src/core/download');

app.setName('shadeisnotphone');
const DATA_DIR = appDataDir();
// Preserve settings and the downloaded scrcpy folder from the old ShadePhone name.
try {
  const legacyDir = path.join(app.getPath('appData'), 'ShadePhone');
  if (!process.env.SHADEISNOTPHONE_HOME && !process.env.SHADEPHONE_HOME && fs.existsSync(legacyDir)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    for (const name of ['settings.json', 'scrcpy']) {
      const src = path.join(legacyDir, name);
      const dst = path.join(DATA_DIR, name);
      if (fs.existsSync(src) && !fs.existsSync(dst)) fs.cpSync(src, dst, { recursive: true });
    }
  }
} catch {}
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
fs.mkdirSync(DATA_DIR, { recursive: true });
app.setPath('userData', DATA_DIR);
if (process.platform === 'win32') app.setAppUserModelId('com.shadeisnotreal.shadeisnotphone');

let settings = loadSettings(SETTINGS_FILE);
let win = null;
let tray = null;
let isQuitting = false;
let bins = null;
let deviceList = [];
const detailCache = new Map();
let lastOnlineSig = '';
let mirrorLog = [];
let mirrorState = emptyMirror();
let downloadState = { active: false, phase: 'idle', percent: 0, received: 0, total: 0, error: null };
let downloadLastSent = 0;
let pollBusy = false;
let previewProc = null;
let previewSerial = null;
let previewLastAttempt = 0;
let updater = null;
let updateCheckTimer = null;
let updateState = { status: app.isPackaged ? 'idle' : 'dev', current: app.getVersion(), version: null, percent: 0, message: null };

function setUpdaterState(patch) {
  updateState = { ...updateState, ...patch, current: app.getVersion() };
  pushState();
}

function initUpdater() {
  if (!app.isPackaged) return;
  try {
    const { autoUpdater } = require('electron-updater');
    updater = autoUpdater;
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;
    autoUpdater.on('checking-for-update', () => setUpdaterState({ status: 'checking', message: null, percent: 0 }));
    autoUpdater.on('update-available', (info) => setUpdaterState({ status: 'available', version: info.version, message: null, percent: 0 }));
    autoUpdater.on('update-not-available', () => setUpdaterState({ status: 'latest', version: app.getVersion(), message: null, percent: 0 }));
    autoUpdater.on('download-progress', (p) => {
      const percent = Math.round(p.percent || 0);
      if (percent !== updateState.percent) setUpdaterState({ status: 'downloading', percent });
    });
    autoUpdater.on('update-downloaded', (info) => setUpdaterState({ status: 'ready', version: info.version, percent: 100, message: null }));
    autoUpdater.on('error', (err) => setUpdaterState({ status: 'error', message: err && err.message ? err.message : String(err) }));
    const check = () => autoUpdater.checkForUpdates().catch((err) => setUpdaterState({ status: 'error', message: err && err.message ? err.message : String(err) }));
    setTimeout(check, 7000);
    updateCheckTimer = setInterval(check, 6 * 60 * 60 * 1000);
  } catch (err) {
    updateState = { status: 'error', message: err && err.message ? err.message : String(err), current: app.getVersion(), version: null, percent: 0 };
  }
}

async function checkForUpdatesNow() {
  if (!updater) {
    return { ok: false, error: 'updater_unavailable', message: updateState.status === 'dev' ? 'Обновления доступны в установленной версии.' : (updateState.message || 'Обновления недоступны.') };
  }
  try {
    await updater.checkForUpdates();
    return { ok: true };
  } catch (err) {
    const message = err && err.message ? err.message : String(err);
    setUpdaterState({ status: 'error', message });
    return { ok: false, error: 'check_failed', message };
  }
}

function installUpdateNow() {
  if (!updater || updateState.status !== 'ready') return { ok: false, error: 'not_ready', message: 'Обновление ещё не готово.' };
  try {
    isQuitting = true;
    setImmediate(() => { try { updater.quitAndInstall(false, true); } catch {} });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: 'install_failed', message: err && err.message ? err.message : String(err) };
  }
}

function emptyMirror() {
  return { running: false, pid: null, serial: null, preset: null, startedAt: null, proc: null };
}

let WIN32 = null;
let lastWinLangId = null;
let layoutSyncBusy = false;

function initWin32() {
  if (process.platform !== 'win32') return;
  try {
    const koffi = require('koffi');
    const user32 = koffi.load('user32.dll');
    WIN32 = {
      GetForegroundWindow: user32.func('void* GetForegroundWindow()'),
      GetWindowThreadProcessId: user32.func('uint32_t GetWindowThreadProcessId(void* hwnd, _Out_ uint32_t* pid)'),
      GetKeyboardLayout: user32.func('uintptr_t GetKeyboardLayout(uint32_t tid)'),
      keybd_event: user32.func('void keybd_event(uint8_t vk, uint8_t scan, uint32_t flags, uintptr_t extra)'),
    };
  } catch (err) {
    WIN32 = null;
    console.warn('Win32 helpers unavailable:', err.message);
  }
}

function parseActiveScrcpyLayout(text) {
  const lines = String(text || '').split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    if (/^\d+:\s+scrcpy\s*$/.test(lines[i].trim())) {
      for (let j = i; j < Math.min(lines.length, i + 40); j++) {
        const m = lines[j].match(/Overlay KeyCharacterMapFile:.*?(keyboard_layout_[a-z0-9_]+)/);
        if (m) return m[1].replace(/^keyboard_layout_/, '');
      }
    }
  }
  return null;
}

async function getActiveScrcpyLayout(serial) {
  try {
    const r = await adb.runAdb(bins.adb, ['-s', serial, 'shell', 'dumpsys', 'input'], { timeout: 8000 });
    return r.ok ? parseActiveScrcpyLayout(r.stdout) : null;
  } catch { return null; }
}

function foregroundWinLayout() {
  if (!WIN32) return null;
  try {
    const hwnd = WIN32.GetForegroundWindow();
    if (!hwnd) return null;
    const pidBox = [0];
    const tid = WIN32.GetWindowThreadProcessId(hwnd, pidBox);
    const pid = Number(pidBox[0]);
    const hkl = WIN32.GetKeyboardLayout(tid);
    const langId = Number(hkl) & 0xffff;
    return { hwnd, tid: Number(tid), pid, langId, primary: langId & 0x3ff };
  } catch { return null; }
}

async function aimKeyboardToWindows(serial) {
  if (!WIN32 || layoutSyncBusy || !mirrorState.running) return;
  const info = foregroundWinLayout();
  if (!info || info.pid !== mirrorState.pid) return;
  const tokens = { 0x19: 'russian', 0x09: 'english' };
  const target = tokens[info.primary];
  if (!target) return;
  layoutSyncBusy = true;
  try {
    let cur = await getActiveScrcpyLayout(serial);
    for (let i = 0; i < 4 && cur && !cur.includes(target); i++) {
      await adb.runAdb(bins.adb, ['-s', serial, 'shell', 'input', 'keycombination', '113', '62']);
      await new Promise((r) => setTimeout(r, 250));
      cur = await getActiveScrcpyLayout(serial);
    }
  } catch {} finally { layoutSyncBusy = false; }
}

function startWinLayoutWatcher() {
  setInterval(() => {
    if (!WIN32 || !mirrorState.running || layoutSyncBusy) return;
    const info = foregroundWinLayout();
    if (!info || info.pid !== mirrorState.pid) return;
    if (lastWinLangId === null) {
      lastWinLangId = info.langId;
      aimKeyboardToWindows(mirrorState.serial).catch(() => {});
      return;
    }
    if (info.langId !== lastWinLangId) {
      lastWinLangId = info.langId;
      aimKeyboardToWindows(mirrorState.serial).catch(() => {});
    }
  }, 350);
}

function binaryOpts() {
  return {
    settingsDir: settings.scrcpyDir || undefined,
    extraDirs: [
      path.join(process.resourcesPath, 'scrcpy'),
      path.join(DATA_DIR, 'scrcpy'),
      path.join(__dirname, '..', 'vendor', 'scrcpy'),
    ],
  };
}

function refreshBins() {
  bins = findBinaries(binaryOpts());
  if (!bins.found) {
    const missing = findBinaries({ settingsDir: settings.scrcpyDir || undefined });
    bins = { ...missing, tried: missing.tried };
  }
}

function binaryInfo() {
  const b = bins || { found: false, tried: [] };
  return {
    found: Boolean(b.found),
    dir: b.dir || null,
    adb: b.adb || null,
    scrcpy: b.scrcpy || null,
    tried: (b.tried || []).slice(0, 8),
    scrcpyVersion: SCRCPY_VERSION,
  };
}

function getState() {
  return {
    version: app.getVersion(),
    dataDir: DATA_DIR,
    settings,
    presets: PRESETS,
    devices: deviceList,
    binaries: binaryInfo(),
    mirror: {
      running: mirrorState.running,
      pid: mirrorState.pid,
      serial: mirrorState.serial,
      preset: mirrorState.preset,
      startedAt: mirrorState.startedAt,
    },
    logs: mirrorLog.slice(-120),
    download: { ...downloadState },
    update: { ...updateState, current: app.getVersion() },
    hotkeys: { window: 'Ctrl+Alt+P', mirror: 'Ctrl+Alt+M' },
  };
}

function send(channel, payload) {
  if (win && !win.isDestroyed()) win.webContents.send(channel, payload);
}

function pushState() {
  send('state', getState());
  updateTrayMenu();
}

function addLog(text) {
  const line = text == null ? '' : String(text);
  if (!line.trim()) return;
  mirrorLog.push(line);
  if (mirrorLog.length > 250) mirrorLog = mirrorLog.slice(-200);
  send('mirror:log', line);
}

let scanning = false;
async function refreshDevices() {
  if (scanning) return deviceList;
  scanning = true;
  try {
    if (!bins || !bins.found) {
      deviceList = [];
      lastOnlineSig = '';
      return deviceList;
    }
    const raw = await adb.listDevices(bins.adb);
    const now = Date.now();
    const enriched = await Promise.all(raw.map(async (d) => {
      if (d.state !== 'device') return { ...d, details: null };
      const key = d.model || d.serial;
      let cached = detailCache.get(key);
      if (!cached || now - cached.at > 30000) {
        try {
          const data = await adb.getDeviceDetails(bins.adb, d.serial);
          cached = { data, at: Date.now() };
          detailCache.set(key, cached);
        } catch {
          cached = cached || null;
        }
      }
      return { ...d, details: cached ? cached.data : null };
    }));
    deviceList = enriched;
    const sig = enriched.filter((d) => d.state === 'device').map((d) => d.serial).sort().join('|');
    const wasEmpty = lastOnlineSig === '';
    lastOnlineSig = sig;
    pushState();
    if (settings.autoMirrorOnConnect && wasEmpty && sig && !mirrorState.running) {
      startMirror().catch(() => {});
    } else {
      ensurePreview();
    }
  } finally {
    scanning = false;
  }
  return deviceList;
}

function pickDefaultSerial() {
  const live = deviceList.filter((d) => d.state === 'device');
  if (!live.length) return null;
  const wired = live.find((d) => d.type === 'usb');
  return (wired || live[0]).serial;
}

async function startMirror(serialArg) {
  if (mirrorState.running) return { ok: false, error: 'already_running', message: 'Зеркало уже запущено' };
  if (!bins || !bins.found) return { ok: false, error: 'no_binaries', message: 'scrcpy и adb не найдены — скачай scrcpy во вкладке «Настройки».' };
  await refreshDevices();
  const live = deviceList.filter((d) => d.state === 'device');
  if (!live.length) return { ok: false, error: 'no_device', message: 'Телефон не подключён. Воткни USB‑кабель или подключись по Wi‑Fi.' };
  let chosen = null;
  if (serialArg) chosen = live.find((d) => d.serial === serialArg) || null;
  if (!chosen) chosen = live.find((d) => d.serial === pickDefaultSerial()) || live[0];
  if (!chosen) return { ok: false, error: 'no_device', message: 'Устройство не найдено.' };

  const model = chosen.model || 'Android';
  const wifiLight = chosen.type === 'wifi' && settings.wifiOptimize;
  const args = buildScrcpyArgs({
    serial: chosen.serial,
    preset: settings.preset,
    audio: settings.audio,
    stayAwake: settings.stayAwake,
    turnScreenOff: settings.turnScreenOff,
    keyboardMode: settings.keyboardMode,
    maxFps: wifiLight ? 30 : undefined,
    videoBitRate: wifiLight ? '3M' : undefined,
    maxSize: wifiLight ? 960 : undefined,
    windowTitle: 'shadeisnotphone — ' + model,
  });

  stopPreview();
  mirrorLog = [];
  let proc;
  try {
    proc = spawn(bins.scrcpy, args, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (err) {
    return { ok: false, error: 'spawn_failed', message: err.message };
  }

  lastWinLangId = null;
  mirrorState = { running: true, pid: proc.pid || null, serial: chosen.serial, preset: settings.preset, startedAt: Date.now(), proc };
  addLog('scrcpy ' + args.join(' '));

  const wire = (stream) => {
    let buf = '';
    stream.setEncoding('utf8');
    stream.on('data', (chunk) => {
      buf += chunk;
      const parts = buf.split(/\r?\n/);
      buf = parts.pop();
      for (const p of parts) addLog(p.trim());
    });
    stream.on('end', () => { if (buf.trim()) addLog(buf.trim()); });
  };
  wire(proc.stdout);
  wire(proc.stderr);

  let finished = false;
  const finish = (note) => {
    if (finished) return;
    finished = true;
    if (note) addLog(note);
    if (mirrorState.proc === proc) {
      mirrorState = emptyMirror();
      pushState();
      ensurePreview();
    }
  };
  proc.on('error', (err) => finish('scrcpy: ' + err.message));
  proc.on('exit', (code) => finish('scrcpy завершён (код ' + (code == null ? '—' : code) + ')'));

  pushState();
  return { ok: true, state: getState() };
}

function stopMirror() {
  if (!mirrorState.running || !mirrorState.proc) return { ok: false, error: 'not_running' };
  try { mirrorState.proc.kill(); } catch (err) { return { ok: false, error: err.message }; }
  return { ok: true };
}

function buildPreviewArgs(serial) {
  return buildScrcpyArgs({
    serial,
    preset: 'balanced',
    maxFps: 30,
    videoBitRate: '3M',
    maxSize: 960,
    audio: false,
    stayAwake: false,
    turnScreenOff: false,
    keyboardMode: 'uhid',
    windowTitle: 'shadeisnotphone Preview',
  }).concat(['--window-x=-10000', '--window-y=-10000', '--window-borderless']);
}

function stopPreview() {
  const p = previewProc;
  previewProc = null;
  previewSerial = null;
  previewLastAttempt = 0;
  if (p) { try { p.kill(); } catch {} }
}

function hidePreviewTaskbar(pid) {
  if (!pid) return;
  const script = [
    'Start-Sleep -Milliseconds 800',
    '$p = Get-Process -Id ' + Number(pid) + ' -ErrorAction SilentlyContinue',
    'if ($p -and $p.MainWindowHandle -ne 0) {',
    "  Add-Type @'",
    'using System; using System.Runtime.InteropServices;',
    'public class ShadePreviewWin {',
    '  [DllImport("user32.dll", EntryPoint="GetWindowLongPtrW")] public static extern IntPtr GetWindowLongPtr(IntPtr h, int i);',
    '  [DllImport("user32.dll", EntryPoint="SetWindowLongPtrW")] public static extern IntPtr SetWindowLongPtr(IntPtr h, int i, IntPtr v);',
    '  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr a, int x, int y, int cx, int cy, uint f);',
    '}',
    "'@",
    '  $h = $p.MainWindowHandle',
    '  $ex = [ShadePreviewWin]::GetWindowLongPtr($h, -20).ToInt64()',
    '  $new = ($ex -bor 0x80) -band (-bnot 0x40000)',
    '  [void][ShadePreviewWin]::SetWindowLongPtr($h, -20, [IntPtr]$new)',
    '  [void][ShadePreviewWin]::SetWindowPos($h, [IntPtr]::Zero, 0, 0, 0, 0, 0x27)',
    '}',
  ].join('\n');
  try {
    execFile('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', script], { windowsHide: true }, () => {});
  } catch {}
}

function ensurePreview() {
  if (!bins || !bins.found) { stopPreview(); return; }
  if (mirrorState.running) return;
  const live = deviceList.filter((d) => d.state === 'device');
  if (!live.length) { stopPreview(); return; }
  const dev = live.find((d) => d.type === 'usb') || live[0];
  if (previewProc && previewSerial === dev.serial) return;
  if (previewProc) stopPreview();
  if (Date.now() - previewLastAttempt < 5000) return;
  previewLastAttempt = Date.now();
  try {
    const proc = spawn(bins.scrcpy, buildPreviewArgs(dev.serial), { windowsHide: true, stdio: 'ignore' });
    previewProc = proc;
    previewSerial = dev.serial;
    hidePreviewTaskbar(proc.pid);
    proc.on('exit', () => { if (previewProc === proc) { previewProc = null; previewSerial = null; } });
    proc.on('error', () => { if (previewProc === proc) { previewProc = null; previewSerial = null; } });
  } catch (err) {
    previewProc = null;
    previewSerial = null;
  }
}

function registerDisplayMediaHandler() {
  session.defaultSession.setDisplayMediaRequestHandler((request, callback) => {
    let called = false;
    const finish = (value) => {
      if (called) return;
      called = true;
      try { callback(value); } catch {}
    };
    desktopCapturer.getSources({ types: ['window'], thumbnailSize: { width: 1, height: 1 } }).then((sources) => {
      const prefix = mirrorState.running ? 'shadeisnotphone — ' : 'shadeisnotphone Preview';
      const src = sources.find((s) => s.name.startsWith(prefix));
      finish(src ? { video: src } : {});
    }).catch(() => finish({}));
  });
}

function applyTheme() {
  const dark = settings.theme === 'dark';
  if (!win || win.isDestroyed()) return;
  try { win.setBackgroundColor(dark ? '#0b0c09' : '#e9e4d7'); } catch {}
  try {
    win.setTitleBarOverlay({ color: '#0b0c09', symbolColor: '#f1ecda', height: 46 });
  } catch {}
}

let previewBusy = false;

async function getPreview(serialArg) {
  if (!bins || !bins.found) return { ok: false, error: 'no_binaries' };
  if (previewBusy) return { ok: false, error: 'busy' };
  const live = deviceList.filter((d) => d.state === 'device');
  let dev = serialArg ? live.find((d) => d.serial === serialArg) : null;
  if (!dev) dev = live.find((d) => d.type === 'usb') || live[0] || null;
  if (!dev) return { ok: false, error: 'no_device' };
  previewBusy = true;
  try {
    const buf = await adb.getScreenshotBuffer(bins.adb, dev.serial);
    let img = nativeImage.createFromBuffer(buf);
    let dataUrl = '';
    if (!img.isEmpty()) {
      const size = img.getSize();
      const w = 260;
      const h = Math.max(1, Math.round(w * size.height / Math.max(1, size.width)));
      img = img.resize({ width: w, height: h });
      dataUrl = img.toDataURL();
    } else {
      dataUrl = 'data:image/png;base64,' + buf.toString('base64');
    }
    return { ok: true, serial: dev.serial, dataUrl, at: Date.now() };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : String(err) };
  } finally {
    previewBusy = false;
  }
}

async function switchKeyboardLayout(serial) {
  if (!bins || !bins.found) return { ok: false, error: 'no_binaries' };
  const live = deviceList.filter((d) => d.state === 'device');
  const dev = serial ? live.find((d) => d.serial === serial) : (live.find((d) => d.type === 'usb') || live[0]);
  if (!dev) return { ok: false, error: 'no_device' };
  const r = await adb.runAdb(bins.adb, ['-s', dev.serial, 'shell', 'input', 'keycombination', '113', '62']);
  await new Promise((res) => setTimeout(res, 250));
  const layout = await getActiveScrcpyLayout(dev.serial);
  return { ok: r.ok, message: ((r.stdout || '') + ' ' + (r.stderr || '')).trim(), layout };
}

async function openKeyboardSettings(serial) {
  if (!bins || !bins.found) return { ok: false, error: 'no_binaries' };
  const live = deviceList.filter((d) => d.state === 'device');
  const dev = serial ? live.find((d) => d.serial === serial) : (live.find((d) => d.type === 'usb') || live[0]);
  if (!dev) return { ok: false, error: 'no_device' };
  const r = await adb.runAdb(bins.adb, ['-s', dev.serial, 'shell', 'am', 'start', '-a', 'android.settings.HARD_KEYBOARD_SETTINGS']);
  return { ok: r.ok, message: ((r.stdout || '') + ' ' + (r.stderr || '')).trim() };
}


const sleepMs = (ms) => new Promise((res) => setTimeout(res, ms));

async function sendUnicodeText(text) {
  const value = String(text == null ? '' : text);
  if (!value.trim()) return { ok: false, error: 'empty', message: 'Текст пустой' };
  if (value.length > 4000) return { ok: false, error: 'too_long', message: 'Слишком длинный текст (максимум 4000 символов)' };
  if (!mirrorState.running || !mirrorState.proc) return { ok: false, error: 'mirror_not_running', message: 'Сначала запусти зеркало и открой текстовое поле на телефоне.' };
  if (!WIN32) return { ok: false, error: 'no_win32', message: 'Win32 helper недоступен' };
  try {
    clipboard.writeText(value);
    await sleepMs(120);
    try {
      execFileSync('powershell.exe', ['-NoProfile', '-Command', '$ws = New-Object -ComObject WScript.Shell; $ws.AppActivate(' + Number(mirrorState.pid) + ') | Out-Null'], { windowsHide: true, timeout: 4000 });
    } catch {}
    await sleepMs(350);
    WIN32.keybd_event(0x11, 0, 0, 0);
    await sleepMs(70);
    WIN32.keybd_event(0x56, 0, 0, 0);
    await sleepMs(60);
    WIN32.keybd_event(0x56, 0, 2, 0);
    await sleepMs(70);
    WIN32.keybd_event(0x11, 0, 2, 0);
    await sleepMs(550);
    const r = await adb.runAdb(bins.adb, ['-s', mirrorState.serial, 'shell', 'input', 'keyevent', '279'], { timeout: 8000 });
    await sleepMs(200);
    try { showWindow(); } catch {}
    if (!r.ok) return { ok: false, error: 'paste_failed', message: (r.stderr || r.stdout || 'keyevent 279 failed').trim() };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: 'send_failed', message: err && err.message ? err.message : String(err) };
  }
}

async function runDownload() {
  if (downloadState.active) return { ok: false, error: 'busy' };
  downloadState = { active: true, phase: 'starting', percent: 0, received: 0, total: 0, error: null };
  send('download:state', { ...downloadState });
  try {
    const dest = path.join(DATA_DIR, 'scrcpy');
    await downloadScrcpy({
      destDir: dest,
      onProgress: (p) => {
        downloadState = {
          active: true,
          phase: p.phase || 'download',
          percent: p.percent || 0,
          received: p.received || 0,
          total: p.total || 0,
          error: null,
        };
        const now = Date.now();
        if (now - downloadLastSent > 100) { downloadLastSent = now; send('download:state', { ...downloadState }); }
      },
    });
    downloadState = { active: false, phase: 'done', percent: 100, received: 0, total: 0, error: null };
    refreshBins();
    detailCache.clear();
    await refreshDevices();
    send('download:state', { ...downloadState });
    pushState();
    return { ok: true, state: getState() };
  } catch (err) {
    downloadState = { active: false, phase: 'error', percent: 0, received: 0, total: 0, error: err.message };
    send('download:state', { ...downloadState });
    pushState();
    return { ok: false, error: err.message, state: getState() };
  }
}

function showWindow() {
  if (!win || win.isDestroyed()) { createWindow(); return; }
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

function updateTrayMenu() {
  if (!tray) return;
  const menu = Menu.buildFromTemplate([
    { label: 'Открыть shadeisnotphone', click: showWindow },
    { type: 'separator' },
    {
      label: mirrorState.running ? 'Остановить зеркало' : 'Зеркалить экран',
      click: async () => {
        if (mirrorState.running) { stopMirror(); return; }
        const r = await startMirror();
        if (!r.ok) { showWindow(); send('notice', { kind: 'error', text: r.message || r.error }); }
      },
    },
    { type: 'separator' },
    { label: 'Выход', click: () => { isQuitting = true; app.quit(); } },
  ]);
  tray.setContextMenu(menu);
  tray.setToolTip('shadeisnotphone' + (mirrorState.running ? ' · зеркало запущено' : ' · телефон на ПК'));
}

function createTray() {
  const iconPath = path.join(__dirname, '..', 'assets', 'tray.png');
  let icon = nativeImage.createFromPath(iconPath);
  if (icon.isEmpty()) icon = nativeImage.createEmpty();
  tray = new Tray(icon);
  tray.on('click', showWindow);
  tray.on('double-click', showWindow);
  updateTrayMenu();
}

function createWindow() {
  win = new BrowserWindow({
    width: 1180,
    height: 820,
    minWidth: 1000,
    minHeight: 680,
    show: false,
    backgroundColor: settings.theme === 'dark' ? '#0b0c09' : '#e9e4d7',
    title: 'shadeisnotphone',
    icon: path.join(__dirname, '..', 'assets', 'icon.ico'),
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#0b0c09', symbolColor: '#f1ecda', height: 46 },
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });
  win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, '..', 'src', 'renderer', 'index.html'));

  win.once('ready-to-show', () => {
    win.show();
    if (process.env.SHADEISNOTPHONE_CAPTURE) captureForDocs().catch((err) => { console.error(err); app.exit(1); });
  });
  win.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault();
      win.hide();
    }
  });
  win.on('closed', () => { win = null; });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file:')) {
      e.preventDefault();
      shell.openExternal(url);
    }
  });
}

async function captureForDocs() {
  await refreshDevices();
  await new Promise((r) => setTimeout(r, 1500));
  const page = process.env.SHADEISNOTPHONE_CAPTURE_PAGE;
  if (page) {
    await win.webContents.executeJavaScript("document.querySelector('[data-page=\"" + page + "\"]').click()");
    await new Promise((r) => setTimeout(r, 800));
  }
  if (process.env.SHADEISNOTPHONE_CAPTURE_SCROLL) {
    await win.webContents.executeJavaScript('window.scrollTo(0, ' + Number(process.env.SHADEISNOTPHONE_CAPTURE_SCROLL) + ')');
    await new Promise((r) => setTimeout(r, 300));
  }
  const img = await win.webContents.capturePage();
  const out = process.env.SHADEISNOTPHONE_CAPTURE;
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, img.toPNG());
  app.exit(0);
}

function registerShortcuts() {
  try { globalShortcut.register('CommandOrControl+Alt+P', () => { if (win) { if (win.isVisible() && win.isFocused()) win.hide(); else showWindow(); } }); } catch {}
  try {
    globalShortcut.register('CommandOrControl+Alt+M', async () => {
      if (mirrorState.running) { stopMirror(); return; }
      const r = await startMirror();
      if (!r.ok) { showWindow(); send('notice', { kind: 'error', text: r.message || r.error }); }
    });
  } catch {}
}

function registerIpc() {
  ipcMain.handle('state:get', () => getState());
  ipcMain.handle('devices:refresh', async () => { await refreshDevices(); return getState(); });
  ipcMain.handle('phone:preview', (_e, serial) => getPreview(serial));
  ipcMain.handle('phone:keyboardSettings', (_e, serial) => openKeyboardSettings(serial));
  ipcMain.handle('phone:switchKeyboardLayout', (_e, serial) => switchKeyboardLayout(serial));
  ipcMain.handle('text:send', (_e, text) => sendUnicodeText(text));
  ipcMain.handle('update:check', () => checkForUpdatesNow());
  ipcMain.handle('update:install', () => installUpdateNow());

  ipcMain.handle('mirror:start', async (_e, serial) => {
    const r = await startMirror(serial);
    return { ...r, state: getState() };
  });
  ipcMain.handle('mirror:stop', () => { const r = stopMirror(); return { ...r, state: getState() }; });

  ipcMain.handle('wifi:connect', async () => {
    if (!bins || !bins.found) return { result: { ok: false, message: 'adb не найден' }, state: getState() };
    let result;
    try { result = await adb.connectWifi(bins.adb); } catch (err) { result = { ok: false, message: err.message }; }
    await refreshDevices();
    return { result, state: getState() };
  });

  ipcMain.handle('wifi:pair', async (_e, payload) => {
    const address = payload && payload.address ? String(payload.address).trim() : '';
    const code = payload && payload.code ? String(payload.code).trim() : '';
    if (!address || !code) return { result: { ok: false, message: 'Укажи IP:порт и код сопряжения' }, state: getState() };
    if (!bins || !bins.found) return { result: { ok: false, message: 'adb не найден' }, state: getState() };
    let result;
    try { result = await adb.pairDevice(bins.adb, address, code); } catch (err) { result = { ok: false, message: err.message }; }
    let connect = null;
    if (result.ok) {
      await new Promise((r) => setTimeout(r, 400));
      try { connect = await adb.connectWifi(bins.adb); } catch (err) { connect = { ok: false, message: err.message }; }
    }
    await refreshDevices();
    return { result, connect, state: getState() };
  });

  ipcMain.handle('wifi:disconnect', async () => {
    if (!bins || !bins.found) return { result: { ok: false, message: 'adb не найден' }, state: getState() };
    let result;
    try { result = await adb.disconnectWifi(bins.adb); } catch (err) { result = { ok: false, message: err.message }; }
    await refreshDevices();
    return { result, state: getState() };
  });

  ipcMain.handle('settings:save', async (_e, patch) => {
    const prevDir = settings.scrcpyDir;
    settings = normalizeSettings({ ...settings, ...(patch || {}) });
    try { saveSettings(SETTINGS_FILE, settings); } catch (err) { return { ok: false, error: err.message, state: getState() }; }
    if (settings.scrcpyDir !== prevDir) { refreshBins(); detailCache.clear(); }
    applyTheme();
    await refreshDevices();
    pushState();
    return { ok: true, state: getState() };
  });

  ipcMain.handle('binaries:choose', async () => {
    const res = await dialog.showOpenDialog(win, { title: 'Папка, где лежат adb.exe и scrcpy.exe', properties: ['openDirectory'] });
    if (res.canceled || !res.filePaths.length) return { cancelled: true, state: getState() };
    const dir = res.filePaths[0];
    if (!looksLikeScrcpyDir(dir)) return { ok: false, error: 'В этой папке нет adb.exe и scrcpy.exe', state: getState() };
    settings = normalizeSettings({ ...settings, scrcpyDir: dir });
    try { saveSettings(SETTINGS_FILE, settings); } catch {}
    refreshBins();
    detailCache.clear();
    await refreshDevices();
    pushState();
    return { ok: true, state: getState() };
  });

  ipcMain.handle('binaries:redetect', async () => {
    refreshBins();
    detailCache.clear();
    await refreshDevices();
    pushState();
    return getState();
  });

  ipcMain.handle('binaries:download', async () => runDownload());

  ipcMain.handle('app:quit', () => { isQuitting = true; app.quit(); return true; });
  ipcMain.handle('app:showDataDir', () => { shell.openPath(DATA_DIR); return true; });
}

async function init() {
  initWin32();
  refreshBins();
  initUpdater();
  registerDisplayMediaHandler();
  startWinLayoutWatcher();
  registerIpc();
  createWindow();
  createTray();
  registerShortcuts();
  await refreshDevices();
  setInterval(() => { refreshDevices().catch(() => {}); }, 3000);
}

if (!app.requestSingleInstanceLock()) {
  app.exit(0);
} else {
  app.on('second-instance', () => showWindow());
  app.on('before-quit', () => {
    isQuitting = true;
    if (mirrorState.proc) { try { mirrorState.proc.kill(); } catch {} }
    stopPreview();
  });
  app.on('will-quit', () => { if (updateCheckTimer) clearInterval(updateCheckTimer); try { globalShortcut.unregisterAll(); } catch {} });
  app.whenReady().then(init).catch((err) => { console.error(err); dialog.showErrorBox('shadeisnotphone', String(err && err.stack || err)); app.exit(1); });
}