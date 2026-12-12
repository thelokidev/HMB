const windows = {
  openWindows: [],
  hasEverCreatedWindow: false,
  nextId: 1,
  windowFromContents: function (webContents) {
    return windows.openWindows.find(w => !w.closed && w.contents === webContents)
  },
  addWindow: function (window) {
    windows.hasEverCreatedWindow = true

    const record = {
      id: windows.nextId.toString(),
      win: window,
      contents: getWindowWebContents(window),
      state: { lastFocused: Date.now() }
    }
    windows.openWindows.push(record)

    window.on('focus', function () {
      record.state.lastFocused = Date.now()
    })

    window.on('close', function (event) {
      if (event.defaultPrevented) return
      // detach WebContentsViews to ensure they aren't destroyed when the window is closed
      window.getContentView().children.slice(1).forEach(child => window.getContentView().removeChildView(child))
      record.closed = true
    })

    window.on('closed', function () {
      windows.removeWindow(window)
      if (!record.contents.isDestroyed()) record.contents.close()
      for (const remainingWindow of windows.getAll()) {
        sendIPCToWindow(remainingWindow, 'tab-state-window-closed', record.id)
      }

      // Quit on last window closed (ignoring secondary and hidden windows)
      if (windows.openWindows.length === 0 && process.platform !== 'darwin' && !browserIsQuitting) {
        app.quit()
      }
    })

    windows.nextId++
  },
  removeWindow: function (window) {
    const index = windows.openWindows.findIndex(w => w.win === window)
    if (index === -1) return
    windows.openWindows.splice(index, 1)

    //unload WebContentsViews when all windows are closed
    if (windows.openWindows.length === 0) {
      destroyAllViews()
    }
  },
  getCurrent: function () {
    const lastFocused = windows.openWindows.filter(w => !w.closed).sort((a, b) => b.state.lastFocused - a.state.lastFocused)[0]
    if (lastFocused) {
      return lastFocused.win
    } else {
      return null
    }
  },
  getAll: function () {
    return windows.openWindows.filter(w => !w.closed).map(w => w.win)
  },
  getState: function (window) {
    return windows.openWindows.find(w => w.win === window).state
  }
}
