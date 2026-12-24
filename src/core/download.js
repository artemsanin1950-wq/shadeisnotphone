'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { Readable, Transform } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const AdmZip = require('adm-zip');
const { appDataDir } = require('./binaries');

const SCRCPY_VERSION = '5.2';
const SCRCPY_ZIP = 'scrcpy-win64-v' + SCRCPY_VERSION + '.zip';
const RELEASE_PATH = 'Genymobile/scrcpy/releases/download/v' + SCRCPY_VERSION + '/' + SCRCPY_ZIP;

const DOWNLOAD_URLS = [
  'https://github.com/' + RELEASE_PATH,
  'https://gh-proxy.com/https://github.com/' + RELEASE_PATH,
];

async function downloadFile(url, dest, onProgress, timeoutMs = 15000) {
  const res = await fetch(url, {
    redirect: 'follow',
    signal: AbortSignal.timeout(timeoutMs),
    headers: { 'User-Agent': 'shadeisnotphone/' + SCRCPY_VERSION },
  });
  if (!res.ok || !res.body) throw new Error('HTTP ' + res.status);

  const total = Number(res.headers.get('content-length')) || 0;
  let received = 0;
  let lastTick = 0;
  const counter = new Transform({
    transform(chunk, _enc, cb) {
      received += chunk.length;
      const now = Date.now();
      if (now - lastTick > 120) {
        lastTick = now;
        if (onProgress) onProgress(received, total);
      }
      cb(null, chunk);
    },
  });

  await fs.promises.mkdir(path.dirname(dest), { recursive: true });
  await pipeline(Readable.fromWeb(res.body), counter, fs.createWriteStream(dest));
  if (total && received !== total) throw new Error('Неполная загрузка: ' + received + ' из ' + total);
  if (onProgress) onProgress(received, total);
  return received;
}

function findExtractedRoot(dir, depth = 0) {
  if (depth > 2) return null;
  try {
    if (fs.existsSync(path.join(dir, 'scrcpy.exe'))) return dir;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const hit = findExtractedRoot(path.join(dir, entry.name), depth + 1);
      if (hit) return hit;
    }
  } catch {
    return null;
  }
  return null;
}

async function downloadScrcpy(opts = {}) {
  const destDir = path.resolve(opts.destDir || path.join(appDataDir(), 'scrcpy'));
  const cacheDir = path.dirname(destDir);
  fs.mkdirSync(cacheDir, { recursive: true });
  const zipPath = path.join(cacheDir, SCRCPY_ZIP);
  const report = opts.onProgress || (() => {});
  const envMirror = process.env.SHADEISNOTPHONE_MIRROR;
  const urls = opts.urls || (envMirror ? [envMirror.replace(/\/$/, '') + '/' + SCRCPY_ZIP] : DOWNLOAD_URLS);

  let lastError = null;
  let ok = false;
  for (const url of urls) {
    try {
      report({ phase: 'download', received: 0, total: 0, url, percent: 0 });
      await downloadFile(url, zipPath, (received, total) => {
        report({ phase: 'download', received, total, url, percent: total ? Math.round(received / total * 100) : 0 });
      });
      ok = true;
      break;
    } catch (err) {
      lastError = err;
    }
  }
  if (!ok) throw new Error('Не удалось скачать scrcpy: ' + (lastError && lastError.message ? lastError.message : 'неизвестная ошибка'));

  report({ phase: 'extract', percent: 100 });
  const tempDir = destDir + '.extracting';
  fs.rmSync(tempDir, { recursive: true, force: true });
  fs.mkdirSync(tempDir, { recursive: true });
  const zip = new AdmZip(zipPath);
  zip.extractAllTo(tempDir, true);
  const extractedRoot = findExtractedRoot(tempDir);
  if (!extractedRoot) throw new Error('В архиве scrcpy не найден scrcpy.exe');

  fs.rmSync(destDir, { recursive: true, force: true });
  if (path.resolve(extractedRoot) === path.resolve(tempDir)) {
    fs.renameSync(tempDir, destDir);
  } else {
    fs.renameSync(extractedRoot, destDir);
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
  try { fs.rmSync(zipPath, { force: true }); } catch {}
  report({ phase: 'done', percent: 100 });
  return { ok: true, dir: destDir };
}

module.exports = { SCRCPY_VERSION, SCRCPY_ZIP, DOWNLOAD_URLS, downloadScrcpy, downloadFile };
