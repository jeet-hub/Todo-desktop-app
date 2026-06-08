// preload.js
const { ipcRenderer } = require('electron');

// Expose safe IPC bridge to renderer
window.electronAPI = {
  minimize:      ()        => ipcRenderer.send('window-minimize'),
  close:         ()        => ipcRenderer.send('window-close'),
  toggleTop:     (val)     => ipcRenderer.send('window-toggle-top', val),
  getStore:      (key)     => ipcRenderer.invoke('get-store', key),
  setStore:      (key, val)=> ipcRenderer.invoke('set-store', key, val),
};
