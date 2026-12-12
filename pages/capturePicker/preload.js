const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('displayPicker', {
  getData: () => ipcRenderer.invoke('display-picker-data'),
  close: result => ipcRenderer.send('display-picker-result', result)
})
