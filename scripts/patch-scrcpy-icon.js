'use strict';

// Replaces the icon resource of the bundled scrcpy.exe with the shadeisnotphone icon,
// so the mirror window and the taskbar show the app portrait icon.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

function findRcedit(dir, depth = 0) {
  if (depth > 7) return null;
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return null; }
  for (const e of entries) {
    if (e.isSymbolicLink()) continue;
    const full = path.join(dir, e.name);
    if (e.isFile() && /^rcedit.*\.exe$/i.test(e.name)) return full;
  }
  for (const e of entries) {
    if (e.isSymbolicLink() || !e.isDirectory()) continue;
    if (e.name === '.bin') continue;
    const hit = findRcedit(path.join(dir, e.name), depth + 1);
    if (hit) return hit;
  }
  return null;
}

const repo = path.resolve(__dirname, '..');
const scrcpyExe = path.join(repo, 'vendor', 'scrcpy', 'scrcpy.exe');
const icon = path.join(repo, 'assets', 'icon.ico');
if (!fs.existsSync(scrcpyExe)) {
  console.log('patch-scrcpy-icon: vendor/scrcpy/scrcpy.exe not found, skipping');
  process.exit(0);
}
if (!fs.existsSync(icon)) { console.error('patch-scrcpy-icon: assets/icon.ico missing'); process.exit(1); }
const rcedit = findRcedit(path.join(repo, 'node_modules'));
if (!rcedit) { console.error('patch-scrcpy-icon: rcedit.exe not found in node_modules (install dev dependencies first)'); process.exit(1); }
execFileSync(rcedit, [scrcpyExe, '--set-icon', icon], { stdio: 'inherit' });
console.log('patched scrcpy.exe icon:', path.relative(repo, scrcpyExe));

// scrcpy calls SDL_SetWindowIcon() at runtime with scrcpy.png from its own folder,
// so the exe resource alone is not enough for the title bar / taskbar icon.
const runtimeIconDst = path.join(repo, 'vendor', 'scrcpy', 'scrcpy.png');
const iconPng = path.join(repo, 'assets', 'icon-256.png');
if (fs.existsSync(iconPng)) {
  fs.copyFileSync(iconPng, runtimeIconDst);
  console.log('replaced runtime icon:', path.relative(repo, runtimeIconDst));
}