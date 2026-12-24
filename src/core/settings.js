'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { PRESETS } = require('./presets');

const DEFAULTS = Object.freeze({
  preset: 'balanced',
  audio: true,
  stayAwake: true,
  turnScreenOff: false,
  autoMirrorOnConnect: false,
  scrcpyDir: '',
  keyboardMode: 'uhid',
  theme: 'light',
  wifiOptimize: true,
  language: 'ru',
});

function normalizeSettings(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const presetIds = PRESETS.map((p) => p.id);
  return {
    preset: presetIds.includes(src.preset) ? src.preset : DEFAULTS.preset,
    audio: typeof src.audio === 'boolean' ? src.audio : DEFAULTS.audio,
    stayAwake: typeof src.stayAwake === 'boolean' ? src.stayAwake : DEFAULTS.stayAwake,
    turnScreenOff: typeof src.turnScreenOff === 'boolean' ? src.turnScreenOff : DEFAULTS.turnScreenOff,
    autoMirrorOnConnect: typeof src.autoMirrorOnConnect === 'boolean' ? src.autoMirrorOnConnect : DEFAULTS.autoMirrorOnConnect,
    scrcpyDir: typeof src.scrcpyDir === 'string' ? src.scrcpyDir : DEFAULTS.scrcpyDir,
    keyboardMode: src.keyboardMode === 'sdk' || src.keyboardMode === 'uhid' ? src.keyboardMode : DEFAULTS.keyboardMode,
    theme: src.theme === 'dark' || src.theme === 'light' ? src.theme : DEFAULTS.theme,
    wifiOptimize: typeof src.wifiOptimize === 'boolean' ? src.wifiOptimize : DEFAULTS.wifiOptimize,
    language: ['ru', 'en', 'zh'].includes(src.language) ? src.language : DEFAULTS.language,
  };
}

function loadSettings(file) {
  try {
    return normalizeSettings(JSON.parse(fs.readFileSync(file, 'utf8')));
  } catch {
    return normalizeSettings({});
  }
}

function saveSettings(file, settings) {
  const dir = path.dirname(file);
  fs.mkdirSync(dir, { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(normalizeSettings(settings), null, 2), 'utf8');
  fs.renameSync(tmp, file);
}

module.exports = { DEFAULTS, normalizeSettings, loadSettings, saveSettings };