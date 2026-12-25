'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('shadeisnotphone', {
  getState: () => ipcRenderer.invoke('state:get'),
  refresh: () => ipcRenderer.invoke('devices:refresh'),
  startMirror: (serial) => ipcRenderer.invoke('mirror:start', serial),
  stopMirror: () => ipcRenderer.invoke('mirror:stop'),
  connectWifi: () => ipcRenderer.invoke('wifi:connect'),
  pairWifi: (address, code) => ipcRenderer.invoke('wifi:pair', { address, code }),
  disconnectWifi: () => ipcRenderer.invoke('wifi:disconnect'),
  saveSettings: (patch) => ipcRenderer.invoke('settings:save', patch),
  chooseScrcpyDir: () => ipcRenderer.invoke('binaries:choose'),
  redetect: () => ipcRenderer.invoke('binaries:redetect'),
  downloadScrcpy: () => ipcRenderer.invoke('binaries:download'),
  quit: () => ipcRenderer.invoke('app:quit'),
  showDataDir: () => ipcRenderer.invoke('app:showDataDir'),
  getPreview: (serial) => ipcRenderer.invoke('phone:preview', serial),
  openKeyboardSettings: (serial) => ipcRenderer.invoke('phone:keyboardSettings', serial),
  switchKeyboardLayout: (serial) => ipcRenderer.invoke('phone:switchKeyboardLayout', serial),
  sendText: (text) => ipcRenderer.invoke('text:send', text),
  checkForUpdates: () => ipcRenderer.invoke('update:check'),
  installUpdate: () => ipcRenderer.invoke('update:install'),
  onState: (cb) => ipcRenderer.on('state', (_e, state) => cb(state)),
  onLog: (cb) => ipcRenderer.on('mirror:log', (_e, line) => cb(line)),
  onDownload: (cb) => ipcRenderer.on('download:state', (_e, st) => cb(st)),
  onNotice: (cb) => ipcRenderer.on('notice', (_e, n) => cb(n)),
});