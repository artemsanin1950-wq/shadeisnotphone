'use strict';

const PRESETS = [
  { id: 'turbo', label: 'Турбо', hint: 'Минимальная задержка', maxFps: 120, videoBitRate: '24M' },
  { id: 'balanced', label: 'Баланс', hint: 'На каждый день', maxFps: 60, videoBitRate: '12M' },
  { id: 'quality', label: 'Качество', hint: 'Максимум деталей', maxFps: 60, videoBitRate: '32M' },
];

const DEFAULT_PRESET = 'balanced';

function getPreset(id) {
  return PRESETS.find((p) => p.id === id) || PRESETS.find((p) => p.id === DEFAULT_PRESET);
}

/**
 * Build the scrcpy argument list. Kept pure so it can be unit-tested and reused
 * by the Electron app, the CLI and the DSH plugin.
 */
function buildScrcpyArgs(opts = {}) {
  const preset = getPreset(opts.preset);
  const args = [];

  if (opts.serial) args.push('-s', String(opts.serial));

  const keyboardMode = opts.keyboardMode === undefined ? 'uhid' : opts.keyboardMode;
  if (keyboardMode && keyboardMode !== 'disabled') args.push('--keyboard=' + keyboardMode);

  const fps = Number.isFinite(opts.maxFps) ? opts.maxFps : preset.maxFps;
  if (fps > 0) args.push('--max-fps=' + fps);

  const bitRate = opts.videoBitRate || preset.videoBitRate;
  if (bitRate && bitRate !== '0') args.push('--video-bit-rate=' + bitRate);

  if (Number.isFinite(opts.maxSize) && opts.maxSize > 0) args.push('--max-size=' + opts.maxSize);

  if (opts.audio === false) args.push('--no-audio');
  if (opts.stayAwake) args.push('--stay-awake');
  if (opts.turnScreenOff) args.push('--turn-screen-off');
  if (opts.windowTitle) args.push('--window-title=' + opts.windowTitle);

  return args;
}

module.exports = { PRESETS, DEFAULT_PRESET, getPreset, buildScrcpyArgs };