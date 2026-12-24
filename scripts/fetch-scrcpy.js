'use strict';

// Downloads scrcpy into vendor/scrcpy for packaging (electron-builder extraResources).
// Usage: node scripts/fetch-scrcpy.js
// Optional: SHADEISNOTPHONE_MIRROR=https://... (direct URL prefix, e.g. a mirror of the release asset)

const fs = require('node:fs');
const path = require('node:path');
const { downloadScrcpy, SCRCPY_VERSION } = require('../src/core/download');

(async () => {
  const destDir = path.resolve(__dirname, '..', 'vendor', 'scrcpy');
  if (fs.existsSync(path.join(destDir, 'scrcpy.exe')) && fs.existsSync(path.join(destDir, 'adb.exe'))) {
    console.log('scrcpy already present in ' + destDir);
    return;
  }
  let last = -1;
  try {
    await downloadScrcpy({
      destDir,
      onProgress: (p) => {
        if (p.phase === 'download') {
          if (p.percent !== last) { last = p.percent; console.log('scrcpy ' + SCRCPY_VERSION + ': ' + p.percent + '%'); }
        } else if (p.phase === 'extract') console.log('extracting scrcpy...');
      },
    });
    console.log('scrcpy ready: ' + destDir);
  } catch (err) {
    console.error(err && err.message ? err.message : err);
    process.exit(1);
  }
})();
