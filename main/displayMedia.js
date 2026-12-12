const displayPickers = new Map()
const displayGrants = new Map()
const pendingDisplayRequests = new Set()
const pendingDisplayPermissions = new Set()

function isDisplayMediaOrigin (value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' ||
      (url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
  } catch {
    return false
  }
}

function sendDisplayStatus () {
  for (const win of windows.getAll()) {
    sendIPCToWindow(win, 'display-media-status', displayGrants.size)
  }
}

async function confirmLegacyDisplayPermission (contents, url) {
  const win = getWindowFromViewContents(contents)
  if (!win || win.isDestroyed() || !isDisplayMediaOrigin(url) ||
      pendingDisplayPermissions.has(contents.id)) return false

  const origin = new URL(url).origin
  const frame = contents.mainFrame
  pendingDisplayPermissions.add(contents.id)
  try {
    const { response } = await dialog.showMessageBox(win, {
      type: 'question',
      message: 'Allow a display sharing request?',
      detail: origin + ' requested access to a display or browser tab.',
      buttons: ['Cancel', 'Continue'],
      defaultId: 0,
      cancelId: 0
    })
    return response === 1 && !contents.isDestroyed() &&
      contents.mainFrame === frame && new URL(contents.getURL()).origin === origin &&
      getWindowFromViewContents(contents) === win
  } finally {
    pendingDisplayPermissions.delete(contents.id)
  }
}

function clearDisplayGrant (contents) {
  if (displayGrants.delete(contents.id)) sendDisplayStatus()
}

function recordDisplayGrant (contents, sourceWindow) {
  const existing = displayGrants.get(contents.id)
  if (existing) {
    if (sourceWindow) existing.sourceWindows.add(sourceWindow)
    return
  }
  displayGrants.set(contents.id, { contents, sourceWindows: new Set(sourceWindow ? [sourceWindow] : []) })
  const onNavigation = (_event, _url, sameDocument, mainFrame) => {
    if (!mainFrame || sameDocument) return
    contents.removeListener('did-start-navigation', onNavigation)
    contents.removeListener('destroyed', onDestroyed)
    clearDisplayGrant(contents)
  }
  const onDestroyed = () => clearDisplayGrant(contents)
  contents.on('did-start-navigation', onNavigation)
  contents.once('destroyed', onDestroyed)
  sendDisplayStatus()
}

function isDirectlySharedWindow (win) {
  return [...displayGrants.values()].some(grant => grant.sourceWindows.has(win))
}

ipc.handle('display-media-status', event => {
  return windows.windowFromContents(event.sender) ? displayGrants.size : 0
})

ipc.handle('display-picker-data', event => {
  if (event.senderFrame !== event.sender.mainFrame) return null
  return displayPickers.get(event.sender.id)?.data || null
})

ipc.on('display-picker-result', (event, result) => {
  if (event.senderFrame !== event.sender.mainFrame) return
  displayPickers.get(event.sender.id)?.finish(result)
})

ipc.handle('display-media-stop', async event => {
  if (event.senderFrame !== event.sender.mainFrame) return
  const win = windows.windowFromContents(event.sender)?.win
  if (!win || win.isDestroyed()) return
  const grants = [...displayGrants.values()]
  if (!grants.length) return
  const { response } = await dialog.showMessageBox(win, {
    type: 'question',
    message: 'Stop all display sharing in HideMyBrowser?',
    detail: 'This reloads the pages that received a sharing grant. Unsaved changes on those pages may be lost.',
    buttons: ['Cancel', 'Stop and reload'],
    defaultId: 0,
    cancelId: 0
  })
  if (response !== 1) return
  for (const { contents } of displayGrants.values()) {
    if (!contents.isDestroyed()) contents.reload()
  }
})

function chooseDisplaySource (parent, contents, data) {
  return new Promise(resolve => {
    const picker = new BrowserWindow({
      parent, modal: true, show: false, width: 500, height: 495,
      autoHideMenuBar: true, resizable: false, title: 'Share video and audio',
      backgroundColor: '#17181a',
      webPreferences: {
        preload: path.join(__dirname, 'pages', 'capturePicker', 'preload.js'),
        contextIsolation: true, sandbox: true, nodeIntegration: false
      }
    })
    const pickerId = picker.webContents.id
    let settled = false
    const finish = (value) => {
      if (settled) return
      settled = true
      displayPickers.delete(pickerId)
      contents.removeListener('destroyed', cancel)
      contents.removeListener('did-start-navigation', onNavigation)
      if (!picker.isDestroyed()) picker.destroy()
      resolve(value)
    }
    const cancel = () => finish(null)
    const onNavigation = (_event, _url, sameDocument, mainFrame) => {
      if (mainFrame && !sameDocument) cancel()
    }
    displayPickers.set(pickerId, { data, finish })
    contents.once('destroyed', cancel)
    contents.on('did-start-navigation', onNavigation)
    picker.on('closed', cancel)
    picker.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    picker.webContents.on('will-navigate', event => event.preventDefault())
    picker.once('ready-to-show', () => picker.show())
    picker.loadFile(path.join(__dirname, 'pages', 'capturePicker', 'index.html')).catch(cancel)
  })
}

function tabCaptureSource (tabId, requester) {
  const tab = viewMap[tabId]?.webContents
  const win = viewStateMap[tabId]?.lastWindow
  if (!tab || tab === requester || tab.isDestroyed() || tab.session !== requester.session ||
      !win || win.isDestroyed() || privacyMode.status(win).enabled ||
      !isDisplayMediaOrigin(tab.getURL())) return null
  return tab
}

function registerDisplayMedia (ses) {
  ses.setDisplayMediaRequestHandler(async (request, callback) => {
    let streams = null
    let requester
    let sourceWindow
    let pending = false
    try {
      const frame = request.frame
      if (!frame || frame !== frame.top || !request.userGesture || !request.videoRequested ||
          !isDisplayMediaOrigin(request.securityOrigin)) return
      const contents = requester = webContents.fromFrame(frame)
      if (!contents || !getTabIDFromWebContents(contents) ||
          pendingDisplayRequests.has(contents.id)) return
      const parent = getWindowFromViewContents(contents)
      if (!parent || parent.isDestroyed()) return
      pendingDisplayRequests.add(contents.id)
      pending = true

      const screens = process.platform === 'win32'
        ? await electron.desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 0, height: 0 } }).catch(() => [])
        : []
      if (contents.isDestroyed() || getWindowFromViewContents(contents) !== parent || request.frame !== frame) return
      const options = []
      for (const tabId of Object.keys(viewMap)) {
        const tab = tabCaptureSource(tabId, contents)
        if (tab) options.push({
          id: 'tab:' + tabId,
          label: tab.getTitle() || new URL(tab.getURL()).hostname,
          detail: new URL(tab.getURL()).origin,
          audio: request.audioRequested ? 'Tab audio' : null,
          url: tab.getURL()
        })
      }
      screens.forEach((source, index) => options.push({
        id: source.id,
        label: screens.length === 1 ? 'Entire screen' : 'Screen ' + (index + 1),
        detail: 'Shares everything visible on this display',
        audio: request.audioRequested ? 'System audio from all apps' : null
      }))
      if (!options.length) return
      const origin = new URL(request.securityOrigin).origin
      const choice = await chooseDisplaySource(parent, contents, {
        origin, options: options.map(({ id, label, detail, audio }) => ({ id, label, detail, audio }))
      })
      if (!choice || contents.isDestroyed() || request.frame !== frame ||
          new URL(contents.getURL()).origin !== origin || parent.isDestroyed()) return
      const option = options.find(item => item.id === choice.id)
      if (!option || (choice.audio !== true && choice.audio !== false)) return
      if (option.id.startsWith('tab:')) {
        const tabId = option.id.slice(4)
        const tab = tabCaptureSource(tabId, contents)
        if (!tab || tab.getURL() !== option.url) return
        sourceWindow = viewStateMap[tabId].lastWindow
        streams = { video: tab.mainFrame }
        if (option.audio && choice.audio) {
          streams.audio = tab.mainFrame
          streams.enableLocalEcho = true
        }
      } else {
        const source = screens.find(item => item.id === option.id)
        if (!source) return
        streams = { video: source }
        if (option.audio && choice.audio) streams.audio = 'loopback'
      }
    } catch (error) {
      console.warn('Display sharing did not start:', error.message)
      streams = null
    } finally {
      if (pending) pendingDisplayRequests.delete(requester.id)
      try {
        callback(streams)
        if (streams?.video && requester && !requester.isDestroyed()) recordDisplayGrant(requester, sourceWindow)
      } catch (error) {
        console.warn('Display sharing request ended before approval:', error.message)
      }
    }
  })
}

app.on('session-created', registerDisplayMedia)
app.once('ready', () => registerDisplayMedia(session.defaultSession))
