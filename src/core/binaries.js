'use strict';

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

function appDataDir() {
  // SHADEPHONE_HOME is kept as a compatibility alias for existing installs and scripts.
  const home = process.env.SHADEISNOTPHONE_HOME || process.env.SHADEPHONE_HOME;
  if (home) return home;
  const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
  return path.join(appData, 'shadeisnotphone');
}

function looksLikeScrcpyDir(dir) {
  try {
    return fs.statSync(path.join(dir, 'adb.exe')).isFile() && fs.statSync(path.join(dir, 'scrcpy.exe')).isFile();
  } catch {
    return false;
  }
}

function candidateDirs(opts = {}) {
  const out = [];
  const add = (dir) => {
    if (!dir) return;
    const full = path.resolve(dir);
    if (!out.some((x) => x.toLowerCase() === full.toLowerCase())) out.push(full);
  };

  add(opts.settingsDir);
  add(process.env.SCRCPY_DIR);
  for (const d of opts.extraDirs || []) add(d);
  add(path.join(appDataDir(), 'scrcpy'));
  add(path.join(os.homedir(), 'tools', 'scrcpy'));
  add(path.join(os.homedir(), 'scoop', 'apps', 'scrcpy', 'current'));

  const pathVar = process.env.PATH || process.env.Path || '';
  for (const p of pathVar.split(path.delimiter)) {
    if (p && /scrcpy/i.test(p)) add(p);
    if (p) add(p);
  }
  return out;
}

function findBinaries(opts = {}) {
  const tried = candidateDirs(opts);
  for (const dir of tried) {
    if (looksLikeScrcpyDir(dir)) {
      return { found: true, dir, adb: path.join(dir, 'adb.exe'), scrcpy: path.join(dir, 'scrcpy.exe'), tried };
    }
  }
  return { found: false, dir: null, adb: null, scrcpy: null, tried };
}

module.exports = { appDataDir, looksLikeScrcpyDir, candidateDirs, findBinaries };