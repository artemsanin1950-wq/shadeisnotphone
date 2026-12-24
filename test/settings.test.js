'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { DEFAULTS, normalizeSettings, saveSettings, loadSettings } = require('../src/core/settings');

test('normalizeSettings fixes bad values', () => {
  const s = normalizeSettings({ preset: 'nope', audio: 'yes', stayAwake: false, scrcpyDir: 5 });
  assert.equal(s.preset, DEFAULTS.preset);
  assert.equal(s.audio, DEFAULTS.audio);
  assert.equal(s.stayAwake, false);
  assert.equal(s.scrcpyDir, '');
});

test('save and load round-trip', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shadeisnotphone-'));
  const file = path.join(dir, 'settings.json');
  saveSettings(file, { preset: 'turbo', turnScreenOff: true, autoMirrorOnConnect: true });
  const s = loadSettings(file);
  assert.equal(s.preset, 'turbo');
  assert.equal(s.turnScreenOff, true);
  assert.equal(s.autoMirrorOnConnect, true);
  assert.equal(s.audio, true);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('missing / broken file returns defaults', () => {
  const s = loadSettings(path.join(os.tmpdir(), 'does-not-exist-shadeisnotphone.json'));
  assert.deepEqual(s, normalizeSettings({}));
});
test('theme and Wi-Fi optimize settings have safe defaults', () => {
  const d = normalizeSettings({});
  assert.equal(d.theme, 'light');
  assert.equal(d.wifiOptimize, true);
  assert.equal(normalizeSettings({ theme: 'dark' }).theme, 'dark');
  assert.equal(normalizeSettings({ theme: 'neon' }).theme, 'light');
  assert.equal(normalizeSettings({ wifiOptimize: false }).wifiOptimize, false);
});
test('interface language defaults to Russian and accepts only ru / en / zh', () => {
  assert.equal(normalizeSettings({}).language, 'ru');
  assert.equal(normalizeSettings({ language: 'en' }).language, 'en');
  assert.equal(normalizeSettings({ language: 'zh' }).language, 'zh');
  assert.equal(normalizeSettings({ language: 'de' }).language, 'ru');
});
