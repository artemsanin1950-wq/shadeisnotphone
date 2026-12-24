'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { buildScrcpyArgs, getPreset, PRESETS } = require('../src/core/presets');

test('balanced preset builds the expected scrcpy flags', () => {
  const args = buildScrcpyArgs({ serial: 'R3CW', preset: 'balanced', audio: true, stayAwake: true, turnScreenOff: false, windowTitle: 'shadeisnotphone' });
  assert.deepEqual(args, [
    '-s', 'R3CW',
    '--keyboard=uhid',
    '--max-fps=60',
    '--video-bit-rate=12M',
    '--stay-awake',
    '--window-title=shadeisnotphone',
  ]);
});

test('turbo preset and optional flags', () => {
  const args = buildScrcpyArgs({ serial: 'phone:5555', preset: 'turbo', audio: false, stayAwake: false, turnScreenOff: true });
  assert.deepEqual(args, ['-s', 'phone:5555', '--keyboard=uhid', '--max-fps=120', '--video-bit-rate=24M', '--no-audio', '--turn-screen-off']);
});

test('quality overrides work', () => {
  const args = buildScrcpyArgs({ preset: 'quality', maxFps: 30, videoBitRate: '4M', maxSize: 1280 });
  assert.deepEqual(args, ['--keyboard=uhid', '--max-fps=30', '--video-bit-rate=4M', '--max-size=1280']);
});

test('unknown preset falls back to balanced', () => {
  assert.equal(getPreset('nope').id, 'balanced');
  assert.equal(PRESETS.length, 3);
});
test('sdk keyboard can be requested explicitly; uhid is the default', () => {
  assert.ok(buildScrcpyArgs({}).includes('--keyboard=uhid'));
  assert.ok(buildScrcpyArgs({ keyboardMode: 'sdk' }).includes('--keyboard=sdk'));
  assert.ok(!buildScrcpyArgs({ keyboardMode: 'disabled' }).some((a) => a.startsWith('--keyboard')));
});
