'use strict';

const api = window.shadeisnotphone;
let state = null;
let selectedSerial = null;
let logLines = [];
let presetsBuilt = false;
let lastConnKey = '';
let downloadLive = null;
let dlBusy = false;
let previewPending = false;
let previewLastAt = 0;
let previewShownFor = null;
let previewAttemptFor = null;
let liveStream = null;
let livePending = false;
let liveKey = null;
let liveAttemptAt = 0;
let darkFrameCount = 0;
let secureOverlayShown = false;
let secureSampleCanvas = null;
let secureMonitorFrom = 0;
const EMPTY_DEFAULT = 'Включи отладку по USB и подключи кабель — телефон появится здесь сам.';

function $(id) { return document.getElementById(id); }
function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function liveDevices() {
  return state ? state.devices.filter(function (d) { return d.state === 'device'; }) : [];
}

function pickChosen() {
  const live = liveDevices();
  if (selectedSerial && live.some(function (d) { return d.serial === selectedSerial; })) return selectedSerial;
  const usb = live.find(function (d) { return d.type === 'usb'; });
  selectedSerial = usb ? usb.serial : (live.length ? live[0].serial : null);
  return selectedSerial;
}

function chosenDevice() {
  if (!state || !selectedSerial) return null;
  return state.devices.find(function (d) { return d.serial === selectedSerial; }) || null;
}

function toast(text, kind) {
  if (!text) return;
  if (window.ShadephoneI18n) text = window.ShadephoneI18n.t(text);
  const box = $('toasts');
  if (!box) return;
  const el = document.createElement('div');
  el.className = 'toast' + (kind ? ' ' + kind : '');
  el.textContent = String(text);
  box.appendChild(el);
  setTimeout(function () {
    el.style.opacity = '0';
    el.style.transform = 'translateY(6px)';
    el.style.transition = 'all 0.2s ease';
    setTimeout(function () { el.remove(); }, 230);
  }, kind === 'error' ? 6000 : 3800);
}

function showPage(name) {
  document.querySelectorAll('.page').forEach(function (p) { p.classList.toggle('active', p.id === 'page-' + name); });
  document.querySelectorAll('.nav-item').forEach(function (b) { b.classList.toggle('active', b.dataset.page === name); });
  const content = document.querySelector('.content');
  if (content) content.scrollTop = 0;
}

function renderLog() {
  const box = $('logBox');
  if (!box) return;
  box.textContent = logLines.length ? logLines.join('\n') : '—';
  box.scrollTop = box.scrollHeight;
}

function updateDownloadUI(dl) {
  if (!dl) return;
  const active = Boolean(dl.active);
  const bar = $('dlBar');
  const wrap = bar.parentElement;
  wrap.classList.toggle('active', active);
  bar.style.width = (dl.percent || 0) + '%';

  let note = '';
  if (active) {
    if (dl.phase === 'download') {
      note = 'Скачивание: ' + (dl.percent || 0) + '%';
      if (dl.total) note += ' · ' + Math.round((dl.received || 0) / 104857.6) / 10 + ' / ' + Math.round(dl.total / 104857.6) / 10 + ' МБ';
    } else if (dl.phase === 'extract') note = 'Распаковка…';
    else note = 'Готовлю загрузку…';
  } else if (dl.error) note = 'Ошибка: ' + dl.error;
  $('dlNote').textContent = note;

  const busy = active || dlBusy;
  $('btnDownload').disabled = busy;
  $('btnDownload2').disabled = busy;
  const label = active ? 'Скачиваю… ' + (dl.percent || 0) + '%' : 'Скачать scrcpy 5.2';
  $('btnDownload').textContent = label;
  $('btnDownload2').textContent = label;
}

function renderConnList() {
  if (!state) return;
  const key = state.devices.map(function (d) {
    return [d.serial, d.state, d.type, d.model || '', (d.details && d.details.model) || ''].join('~');
  }).join('|') + '||' + (selectedSerial || '');
  if (key === lastConnKey) return;
  lastConnKey = key;
  const box = $('connList');
  if (!state.devices.length) { box.innerHTML = ''; return; }

  box.innerHTML = state.devices.map(function (d) {
    const live = d.state === 'device';
    const sel = live && d.serial === selectedSerial;
    const icon = d.type === 'wifi'
      ? '<span class="conn-icon"><svg viewBox="0 0 24 24" fill="none"><path d="M3 9.5a14 14 0 0 1 18 0M6.5 13a9 9 0 0 1 11 0M10 16.5a4 4 0 0 1 4 0" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="12" cy="20" r="1.2" fill="currentColor"/></svg></span>'
      : '<span class="conn-icon"><svg viewBox="0 0 24 24" fill="none"><path d="M12 3v15M12 3l-2.6 3M12 3l2.6 3M12 11l4.2-2.7M12 15l-4-2.7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="20" r="1.6" fill="currentColor"/><rect x="15.8" y="6" width="3.4" height="3.4" rx=".7" stroke="currentColor" stroke-width="1.4"/></svg></span>';
    const label = esc(d.details && d.details.model ? d.details.model : (d.model || d.serial));
    const serial = esc(d.serial);
    if (!live) {
      const note = d.state === 'unauthorized' ? 'подтверди отладку на телефоне' : d.state;
      return '<button class="conn-row" disabled data-serial="' + serial + '"><span class="radio"></span>' + icon + '<span class="conn-text"><b>' + label + '</b><span class="mono">' + serial + '</span></span><span class="conn-note">' + esc(note) + '</span></button>';
    }
    return '<button class="conn-row' + (sel ? ' selected' : '') + '" data-serial="' + serial + '"><span class="radio"></span>' + icon + '<span class="conn-text"><b>' + label + '</b><span class="mono">' + serial + '</span></span><span class="pill ' + d.type + '">' + (d.type === 'wifi' ? 'Wi‑Fi' : 'USB') + '</span></button>';
  }).join('');
}

function liveKeyForState() {
  if (!state || !state.binaries.found) return null;
  if (liveDevices().length === 0) return null;
  return state.mirror && state.mirror.running ? 'mirror' : 'preview';
}

function applyLiveVisibility() {
  const v = $('phoneVideo');
  if (!v) return;
  const img = $('phonePreview');
  const fb = $('phoneFallback');
  const live = Boolean(liveStream);
  v.classList.toggle('hidden', !live);
  if (!live) { darkFrameCount = 0; setSecureOverlay(false); }
  if (live) { img.classList.add('hidden'); fb.classList.add('hidden'); return; }
  const hasStill = Boolean(previewShownFor && img.getAttribute('src'));
  img.classList.toggle('hidden', !hasStill);
  fb.classList.toggle('hidden', hasStill);
}

function setSecureOverlay(show) {
  secureOverlayShown = Boolean(show);
  const ov = $('secureOverlay');
  if (ov) ov.classList.toggle('hidden', !secureOverlayShown);
}

function checkSecureVideoFrame() {
  if (!liveStream || document.visibilityState !== 'visible') {
    if (secureOverlayShown || darkFrameCount) { darkFrameCount = 0; setSecureOverlay(false); }
    return;
  }
  if (Date.now() < secureMonitorFrom) {
    if (secureOverlayShown || darkFrameCount) { darkFrameCount = 0; setSecureOverlay(false); }
    return;
  }
  const v = $('phoneVideo');
  if (!v || v.readyState < 2 || !v.videoWidth) return;
  try {
    if (!secureSampleCanvas) {
      secureSampleCanvas = document.createElement('canvas');
      secureSampleCanvas.width = 16;
      secureSampleCanvas.height = 16;
    }
    const ctx = secureSampleCanvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(v, 0, 0, 16, 16);
    const data = ctx.getImageData(0, 0, 16, 16).data;
    let maxLum = 0;
    let sumLum = 0;
    for (let i = 0; i < data.length; i += 4) {
      const lum = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
      if (lum > maxLum) maxLum = lum;
      sumLum += lum;
    }
    const avgLum = sumLum / (data.length / 4);
    if (maxLum < 90 && avgLum < 5) darkFrameCount += 1; else darkFrameCount = 0;
    const show = darkFrameCount >= 3;
    if (show !== secureOverlayShown) setSecureOverlay(show);
  } catch (e) {
    /* cross-origin or not ready: never break the live preview */
  }
}

function stopLiveVideo() {
  setSecureOverlay(false);
  darkFrameCount = 0;
  if (liveStream) {
    try { liveStream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
    liveStream = null;
  }
  const v = $('phoneVideo');
  if (v) { try { v.pause(); } catch (e) {} v.srcObject = null; }
  liveKey = null;
  applyLiveVisibility();
}

async function startLiveVideo(key) {
  if (livePending || liveStream) return;
  livePending = true;
  liveAttemptAt = Date.now();
  let stream = null;
  try {
    stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
    if (liveKey !== key || !state) {
      stream.getTracks().forEach(function (t) { t.stop(); });
      return;
    }
    liveStream = stream;
    darkFrameCount = 0;
    secureMonitorFrom = Date.now() + 3000;
    setSecureOverlay(false);
    const v = $('phoneVideo');
    v.srcObject = stream;
    try { await v.play(); } catch (e) {}
    applyLiveVisibility();
    const track = stream.getVideoTracks()[0];
    if (track) track.addEventListener('ended', function () {
      if (liveStream === stream) {
        liveStream = null;
        liveKey = null;
        liveAttemptAt = 0;
        applyLiveVisibility();
      }
    });
  } catch (err) {
    if (stream) { try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} }
  } finally {
    livePending = false;
  }
}

function syncLivePreview() {
  if (!state) return;
  const want = liveKeyForState();
  if (!want) {
    if (liveStream || liveKey) stopLiveVideo();
    return;
  }
  if (liveStream && liveKey === want) return;
  if (liveKey !== want) {
    if (liveStream || liveKey) stopLiveVideo();
    liveKey = want;
    liveAttemptAt = 0;
  }
  if (livePending) return;
  if (Date.now() - liveAttemptAt < 900) return;
  startLiveVideo(want);
}

function clearPreview() {
  const img = $('phonePreview');
  if (img) { img.classList.add('hidden'); img.removeAttribute('src'); }
  const fb = $('phoneFallback');
  if (fb && !liveStream) fb.classList.remove('hidden');
  previewShownFor = null;
}

function showPreview(serial, dataUrl) {
  if (!serial || !dataUrl) return;
  previewShownFor = serial;
  const img = $('phonePreview');
  img.src = dataUrl;
  if (!liveStream) {
    img.classList.remove('hidden');
    $('phoneFallback').classList.add('hidden');
  }
}

async function refreshPreview(force) {
  if (!state || previewPending || liveStream) return;
  if (state.mirror && state.mirror.running && !force) return;
  if (!force && document.visibilityState !== 'visible') return;
  if (!force && Date.now() - previewLastAt < 6000) return;
  const dev = chosenDevice();
  if (!dev) return;
  previewPending = true;
  previewLastAt = Date.now();
  try {
    const res = await api.getPreview(dev.serial);
    if (res && res.ok && res.serial && res.dataUrl) {
      const cur = chosenDevice();
      if (cur && cur.serial === res.serial) showPreview(res.serial, res.dataUrl);
    }
  } catch (err) {
    /* preview is optional: keep the placeholder on failure */
  } finally {
    previewPending = false;
  }
}


function renderUpdate(u) {
  u = u || { status: 'idle', current: state ? state.version : '' };
  const tr = function (x) { return window.ShadephoneI18n ? window.ShadephoneI18n.t(x) : x; };
  let status = '';
  let pillText = '';
  let showPill = false;
  switch (u.status) {
    case 'dev': status = tr('Обновления доступны в установленной версии.'); break;
    case 'idle': status = tr('Автопроверка GitHub Releases включена.'); break;
    case 'checking': status = tr('Проверяю обновления…'); break;
    case 'latest': status = tr('У тебя последняя версия.'); break;
    case 'available': status = tr('Доступна версия') + ' ' + (u.version || '') + ' — ' + tr('скачиваю…'); break;
    case 'downloading': status = tr('Скачиваю') + ' ' + (u.version || '') + ' · ' + (u.percent || 0) + '%'; break;
    case 'ready': status = tr('Версия') + ' ' + (u.version || '') + ' ' + tr('загружена. Перезапусти приложение, чтобы обновиться.'); break;
    case 'error': status = tr('Не удалось проверить обновления:') + ' ' + String(u.message || '').split('\n')[0].slice(0, 220); break;
    default: status = '';
  }
  if (u.status === 'available' || u.status === 'downloading') {
    showPill = true;
    pillText = tr('Скачиваю обновление') + ' · ' + (u.percent || 0) + '%';
  } else if (u.status === 'ready') {
    showPill = true;
    pillText = tr('Обновление готово') + ' · ' + (u.version || '') + ' · ' + tr('перезапустить');
  }
  if ($('updateStatus')) $('updateStatus').textContent = status;
  if ($('updateCurrent')) $('updateCurrent').textContent = u.current || (state ? state.version : '');
  if ($('updateBar')) $('updateBar').style.width = Math.max(0, Math.min(100, u.percent || 0)) + '%';
  if ($('updateProgress')) $('updateProgress').classList.toggle('hidden', !(u.status === 'downloading' || u.status === 'available'));
  if ($('updatePill')) { $('updatePill').textContent = pillText; $('updatePill').classList.toggle('hidden', !showPill); }
  if ($('btnInstallUpdate')) $('btnInstallUpdate').classList.toggle('hidden', u.status !== 'ready');
  if ($('btnCheckUpdate')) $('btnCheckUpdate').disabled = u.status === 'checking' || u.status === 'downloading' || u.status === 'available';
}

function applyState(next) {
  if (!next) return;
  state = next;

  const languageName = ['ru', 'en', 'zh'].includes(state.settings.language) ? state.settings.language : 'ru';
  if (window.ShadephoneI18n) window.ShadephoneI18n.setLang(languageName);

  const themeName = state.settings.theme === 'dark' ? 'dark' : 'light';
  if (document.documentElement.dataset.theme !== themeName) document.documentElement.dataset.theme = themeName;
  document.querySelectorAll('.theme-btn[data-theme-choice]').forEach(function (b) { b.classList.toggle('active', b.dataset.themeChoice === themeName); });
  document.querySelectorAll('.lang-btn').forEach(function (b) { b.classList.toggle('active', b.dataset.langChoice === languageName); });

  $('versionTag').textContent = 'v' + state.version;
  $('aboutVersion').textContent = state.version;
  $('appVersionTag').textContent = state.version;
  renderUpdate(state.update);
  $('scrcpyVersionTag').textContent = state.binaries.scrcpyVersion || '5.2';

  const found = Boolean(state.binaries.found);
  const live = liveDevices();
  pickChosen();
  const chosen = chosenDevice();

  $('setupBanner').classList.toggle('hidden', found);
  const showEmpty = found && live.length === 0;
  $('homeEmpty').classList.toggle('hidden', !showEmpty);
  $('homeContent').classList.toggle('hidden', !(found && live.length > 0));

  const unauthorized = state.devices.find(function (d) { return d.state === 'unauthorized'; });
  const emptyP = document.querySelector('#homeEmpty > p');
  if (emptyP) emptyP.textContent = unauthorized
    ? 'Телефон найден, но не авторизован — подтверди «Разрешить отладку по USB» на экране телефона.'
    : EMPTY_DEFAULT;

  const dot = $('titleDot');
  dot.classList.toggle('connected', live.length > 0);
  let status = 'поиск телефона…';
  if (!found) status = 'scrcpy не найден';
  else if (live.length > 0) status = (chosen ? ((chosen.details && chosen.details.model) || chosen.model || chosen.serial) : 'телефон') + (chosen && chosen.type === 'wifi' ? ' · Wi‑Fi' : ' · USB');
  else if (state.devices.length > 0) status = 'телефон не авторизован';
  $('titleStatus').textContent = status;

  if (chosen) {
    const details = chosen.details || {};
    $('deviceModel').textContent = details.model || chosen.model || chosen.serial;
    const bits = [];
    if (details.android) bits.push('Android ' + details.android);
    if (details.battery != null) bits.push('заряд ' + details.battery + '%');
    if (chosen.type === 'wifi') bits.push('по сети');
    $('deviceMeta').textContent = bits.join(' · ') || 'Android';
    $('deviceTypePill').textContent = chosen.type === 'wifi' ? 'Wi‑Fi' : 'USB';
    $('deviceTypePill').className = 'pill ' + chosen.type;
    $('deviceSerial').textContent = chosen.serial;
  }

  const preset = state.presets.find(function (p) { return p.id === state.settings.preset; }) || state.presets[0];
  if (preset) {
    $('presetNow').textContent = preset.label;
    $('presetInfo').textContent = preset.maxFps + ' fps · ' + preset.videoBitRate.replace('M', ' Мбит/с');
  }

  const running = Boolean(state.mirror && state.mirror.running);
  $('btnMirror').classList.toggle('hidden', running);
  $('btnStop').classList.toggle('hidden', !running);
  $('mirrorState').classList.toggle('hidden', !running);
  $('mirrorPid').textContent = state.mirror.pid != null ? String(state.mirror.pid) : '—';
  $('btnWifiConnect').disabled = running;
  $('btnWifiDisconnect').disabled = running;

  const wifiLive = live.find(function (d) { return d.type === 'wifi'; });
  const wifiAny = state.devices.some(function (d) { return d.type === 'wifi'; });
  const tr = function (x) { return window.ShadephoneI18n ? window.ShadephoneI18n.t(x) : x; };
  let wifiText = wifiLive ? tr('Wi‑Fi подключён') + ' · ' + wifiLive.serial : tr('Wi‑Fi не подключён');
  if (wifiLive && state.settings.wifiOptimize) wifiText += ' · ' + tr('лёгкий профиль');
  $('wifiInfo').textContent = wifiText;
  $('wifiInfo').classList.toggle('on', Boolean(wifiLive));
  $('btnWifiDisconnect').classList.toggle('hidden', !wifiAny);

  $('pathScrcpy').textContent = state.binaries.scrcpy || 'не найден';
  $('pathAdb').textContent = state.binaries.adb || 'не найден';

  document.querySelectorAll('input.switch[data-setting]').forEach(function (el) {
    el.checked = Boolean(state.settings[el.dataset.setting]);
  });
  const kb = $('keyboardMode');
  if (kb) kb.value = state.settings.keyboardMode || 'uhid';

  if (!presetsBuilt && state.presets && state.presets.length) {
    $('presetGrid').innerHTML = state.presets.map(function (p) {
      return '<button class="preset" data-preset="' + esc(p.id) + '"><span class="p-tick">✓</span><span class="p-label">' + esc(p.label) + '</span><span class="p-hint">' + esc(p.hint) + '</span><span class="p-specs">' + p.maxFps + ' fps · ' + esc(p.videoBitRate) + '</span></button>';
    }).join('');
    presetsBuilt = true;
  }
  document.querySelectorAll('.preset').forEach(function (b) {
    b.classList.toggle('active', b.dataset.preset === state.settings.preset);
  });

  logLines = Array.isArray(state.logs) ? state.logs.slice() : [];
  renderLog();

  if (!(downloadLive && downloadLive.active)) updateDownloadUI(state.download || { active: false, phase: 'idle', percent: 0 });
  renderConnList();

  const serialNow = chosen ? chosen.serial : null;
  if (serialNow && serialNow !== previewAttemptFor) {
    previewAttemptFor = serialNow;
    previewLastAt = 0;
    clearPreview();
  }
  syncLivePreview();
  if (serialNow && !running && !liveStream) refreshPreview(false);
  if (window.ShadephoneI18n) window.ShadephoneI18n.translateDom();
}

function guard(fn) {
  return async function (ev) {
    try { await fn(ev); } catch (err) { toast(err && err.message ? err.message : String(err), 'error'); }
  };
}

function bindEvents() {
  document.querySelectorAll('.nav-item').forEach(function (b) {
    b.addEventListener('click', function () { showPage(b.dataset.page); });
  });
  document.querySelectorAll('.theme-btn[data-theme-choice]').forEach(function (b) {
    b.addEventListener('click', guard(async function () {
      const res = await api.saveSettings({ theme: b.dataset.themeChoice });
      if (res.state) applyState(res.state);
      if (!res.ok) toast(res.error || 'Не удалось сохранить тему', 'error');
    }));
  });
  document.querySelectorAll('.lang-btn').forEach(function (b) {
    b.addEventListener('click', guard(async function () {
      const res = await api.saveSettings({ language: b.dataset.langChoice });
      if (res && res.ok) { location.reload(); return; }
      toast((res && res.error) || 'Не удалось сохранить язык', 'error');
    }));
  });

  $('btnGoQuality').addEventListener('click', function () { showPage('quality'); });
  $('btnGoHelp').addEventListener('click', function () { showPage('help'); });

  $('btnRefresh').addEventListener('click', guard(async function () {
    $('btnRefresh').disabled = true;
    try { applyState(await api.refresh()); toast('Список устройств обновлён', 'ok'); }
    finally { $('btnRefresh').disabled = false; }
  }));

  $('btnMirror').addEventListener('click', guard(async function () {
    const serial = selectedSerial;
    if (!serial) { toast('Сначала подключи телефон', 'error'); return; }
    $('btnMirror').disabled = true;
    $('btnMirror').textContent = 'Запуск…';
    try {
      const res = await api.startMirror(serial);
      if (res.state) applyState(res.state);
      if (!res.ok) toast(res.message || res.error || 'Не удалось запустить зеркало', 'error');
    } finally {
      $('btnMirror').disabled = false;
      $('btnMirror').textContent = 'Зеркалить экран';
      if (state) applyState(state);
    }
  }));

  $('btnStop').addEventListener('click', guard(async function () {
    $('btnStop').disabled = true;
    try {
      const res = await api.stopMirror();
      if (res.state) applyState(res.state);
      if (!res.ok) toast('Зеркало уже остановлено', 'info');
    } finally { $('btnStop').disabled = false; }
  }));

  $('connList').addEventListener('click', function (e) {
    const row = e.target.closest('.conn-row');
    if (!row || row.disabled) return;
    selectedSerial = row.dataset.serial;
    applyState(state);
  });

  $('btnWifiConnect').addEventListener('click', guard(async function () {
    $('btnWifiConnect').disabled = true;
    const old = $('btnWifiConnect').textContent;
    $('btnWifiConnect').textContent = 'Подключаюсь…';
    try {
      const res = await api.connectWifi();
      if (res.state) applyState(res.state);
      const r = res.result || {};
      if (r.ok) toast(r.already ? (r.message || 'Wi‑Fi уже подключён') : 'Wi‑Fi подключён: ' + r.address, 'ok');
      else toast(r.message || r.error || 'Не удалось подключить Wi‑Fi', 'error');
    } finally { $('btnWifiConnect').textContent = old; if (state) applyState(state); }
  }));

  $('btnWifiDisconnect').addEventListener('click', guard(async function () {
    const res = await api.disconnectWifi();
    if (res.state) applyState(res.state);
    const r = res.result || {};
    toast(r.message || (r.ok ? 'Wi‑Fi отключён' : 'Не удалось отключить'), r.ok ? 'ok' : 'error');
  }));

  $('btnPair').addEventListener('click', guard(async function () {
    const address = $('pairAddress').value.trim();
    const code = $('pairCode').value.trim();
    if (!address || !code) { toast('Введи IP:порт и код сопряжения', 'error'); return; }
    $('btnPair').disabled = true;
    $('pairResult').textContent = 'Сопрягаю…';
    try {
      const res = await api.pairWifi(address, code);
      if (res.state) applyState(res.state);
      if (res.result && res.result.ok) {
        $('pairResult').textContent = res.connect && res.connect.ok ? 'Готово: ' + res.connect.address : 'Сопряжено. Теперь нажми «Подключить по Wi‑Fi».';
        toast('Сопряжено', 'ok');
        $('pairCode').value = '';
      } else {
        $('pairResult').textContent = (res.result && res.result.message) || 'Не удалось сопрячь';
        toast((res.result && res.result.message) || 'Не удалось сопрячь', 'error');
      }
    } finally { $('btnPair').disabled = false; }
  }));

  async function startDownload() {
    if (dlBusy) return;
    dlBusy = true;
    try {
      updateDownloadUI({ active: true, phase: 'starting', percent: 0 });
      const res = await api.downloadScrcpy();
      if (res.state) applyState(res.state);
      if (res.ok) toast('scrcpy установлен — можно зеркалить', 'ok');
      else toast(res.error || 'Не удалось скачать scrcpy', 'error');
    } catch (err) {
      toast(err && err.message ? err.message : String(err), 'error');
    } finally {
      dlBusy = false;
      downloadLive = null;
      if (state) applyState(state);
    }
  }
  $('btnDownload').addEventListener('click', guard(startDownload));
  $('btnDownload2').addEventListener('click', guard(startDownload));

  async function chooseDir() {
    const res = await api.chooseScrcpyDir();
    if (res.state) applyState(res.state);
    if (res.cancelled) return;
    if (res.ok) toast('Папка сохранена', 'ok');
    else toast(res.error || 'В папке нет adb.exe и scrcpy.exe', 'error');
  }
  $('btnChooseDir').addEventListener('click', guard(chooseDir));
  $('btnChooseDir2').addEventListener('click', guard(chooseDir));

  $('btnRedetect').addEventListener('click', guard(async function () {
    const s = await api.redetect();
    applyState(s);
    toast(s.binaries.found ? 'scrcpy найден' : 'scrcpy не найден — скачай или укажи папку', s.binaries.found ? 'ok' : 'error');
  }));

  $('keyboardMode').addEventListener('change', guard(async function (e) {
    const res = await api.saveSettings({ keyboardMode: e.target.value });
    if (res.state) applyState(res.state);
    if (res.ok) toast(e.target.value === 'uhid' ? 'Ввод: UHID. Выбери русскую раскладку физической клавиатуры на телефоне.' : 'Ввод: SDK. Работает только ASCII; перезапусти зеркало.', 'ok');
    else toast(res.error || 'Не удалось сохранить режим ввода', 'error');
  }));


  $('btnSendText').addEventListener('click', guard(async function () {
    const el = $('textToPhone');
    const text = el.value;
    if (!text.trim()) { toast('Введи текст для отправки', 'error'); return; }
    if (!state || !state.mirror || !state.mirror.running) { toast('Сначала запусти зеркало и открой поле ввода на телефоне', 'error'); return; }
    $('btnSendText').disabled = true;
    $('textSendResult').textContent = 'Отправляю…';
    try {
      const res = await api.sendText(text);
      if (res && res.ok) { $('textSendResult').textContent = 'Отправлено'; toast('Текст отправлен на телефон', 'ok'); }
      else { $('textSendResult').textContent = (res && res.message) || 'Ошибка'; toast((res && res.message) || 'Не удалось отправить текст', 'error'); }
    } finally { $('btnSendText').disabled = false; }
  }));

  $('btnKeyboardSettings').addEventListener('click', guard(async function () {
    const res = await api.openKeyboardSettings(selectedSerial);
    if (res && res.ok) toast('На телефоне открыты настройки физической клавиатуры', 'ok');
    else toast((res && (res.message || res.error)) || 'Не удалось открыть настройки клавиатуры', 'error');
  }));

  $('btnSwitchLayout').addEventListener('click', guard(async function () {
    const res = await api.switchKeyboardLayout(selectedSerial);
    if (res && res.ok) {
      let name = res.layout || '';
      if (name === 'russian') name = 'русская';
      else if (name.startsWith('english')) name = 'English (US)';
      toast('Раскладка клавиатуры: ' + (name || 'переключена'), 'ok');
    } else toast((res && (res.message || res.error)) || 'Не удалось переключить раскладку', 'error');
  }));

  document.addEventListener('change', guard(async function (e) {
    if (!e.target || !e.target.matches || !e.target.matches('input.switch[data-setting]')) return;
    const key = e.target.dataset.setting;
    const patch = {};
    patch[key] = e.target.checked;
    const res = await api.saveSettings(patch);
    if (res.state) applyState(res.state);
    if (!res.ok) toast(res.error || 'Не удалось сохранить настройку', 'error');
  }));

  $('presetGrid').addEventListener('click', guard(async function (e) {
    const btn = e.target.closest('.preset');
    if (!btn) return;
    const res = await api.saveSettings({ preset: btn.dataset.preset });
    if (res.state) applyState(res.state);
    if (res.ok) {
      const p = state.presets.find(function (x) { return x.id === btn.dataset.preset; });
      toast('Пресет: ' + (p ? p.label : btn.dataset.preset) + ' — применится при следующем запуске зеркала', 'ok');
    } else toast(res.error || 'Не удалось сохранить пресет', 'error');
  }));

  $('btnCheckUpdate').addEventListener('click', guard(async function () {
    $('btnCheckUpdate').disabled = true;
    try {
      const res = await api.checkForUpdates();
      applyState(await api.getState());
      if (!res.ok) toast(res.message || 'Не удалось проверить обновления', 'error');
      else toast('Проверка обновлений запущена', 'ok');
    } finally { $('btnCheckUpdate').disabled = false; }
  }));
  $('btnInstallUpdate').addEventListener('click', guard(async function () {
    const res = await api.installUpdate();
    if (!res.ok) toast(res.message || 'Не удалось установить обновление', 'error');
  }));
  $('updatePill').addEventListener('click', guard(async function () {
    if (state && state.update && state.update.status === 'ready') {
      const res = await api.installUpdate();
      if (!res.ok) toast(res.message || 'Не удалось установить обновление', 'error');
      return;
    }
    showPage('settings');
    setTimeout(function () { const p = $('updatePanel'); if (p) p.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 60);
  }));
  $('btnQuit').addEventListener('click', function () { api.quit(); });
  $('btnDataDir').addEventListener('click', guard(async function () { await api.showDataDir(); }));
}

async function init() {
  api.onState(function (s) { applyState(s); });
  api.onLog(function (line) {
    logLines.push(line);
    if (logLines.length > 250) logLines.shift();
    renderLog();
  });
  api.onDownload(function (st) { downloadLive = st; updateDownloadUI(st); });
  api.onNotice(function (n) { toast(n && n.text ? n.text : '', n && n.kind === 'error' ? 'error' : 'info'); });

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') { previewLastAt = 0; syncLivePreview(); refreshPreview(false); }
  });
  setInterval(syncLivePreview, 1000);
  setInterval(checkSecureVideoFrame, 500);

  bindEvents();
  try { applyState(await api.getState()); }
  catch (err) { toast(err && err.message ? err.message : String(err), 'error'); }
}

init();