const {contextBridge, ipcRenderer} = require('electron');
contextBridge.exposeInMainWorld('desk', {quit: () => ipcRenderer.send('quit'), full: () => ipcRenderer.invoke('full'), isFull: () => ipcRenderer.sendSync('isfull')});
