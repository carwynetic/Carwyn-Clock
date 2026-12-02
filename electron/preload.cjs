const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('carwynAPI', {
  loadData: () => ipcRenderer.invoke('storage:load'),
  saveData: (payload) => ipcRenderer.invoke('storage:save', payload),
  toggleFullscreen: () => ipcRenderer.invoke('window:toggleFullscreen'),
  isFullscreen: () => ipcRenderer.invoke('window:isFullscreen'),
  setFullscreen: (flag) => ipcRenderer.invoke('window:setFullscreen', flag),
  onFullscreenChanged: (callback) => {
    const listener = (_event, state) => callback(state);
    ipcRenderer.on('window:fullscreenChanged', listener);
    return () => ipcRenderer.removeListener('window:fullscreenChanged', listener);
  },
});
