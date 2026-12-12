const privacyMode = {
  isSupported (win) {
    return !!win && !win.isDestroyed() &&
      (process.platform === 'win32' || process.platform === 'darwin') &&
      typeof win.setContentProtection === 'function' &&
      typeof win.isContentProtected === 'function'
  },

  status (win) {
    if (!privacyMode.isSupported(win)) return { supported: false, enabled: false }
    try {
      return { supported: true, enabled: win.isContentProtected() }
    } catch (error) {
      console.warn('Could not read screen share privacy:', error.message)
      return { supported: true, enabled: false, error: true }
    }
  },

  toggle (win) {
    const before = privacyMode.status(win)
    if (!before.supported || before.error) return before

    const requested = !before.enabled
    if (requested && isDirectlySharedWindow(win)) {
      const result = { ...before, error: true, reason: 'sharing' }
      sendIPCToWindow(win, 'privacy-mode-toggled', result)
      return result
    }
    try {
      win.setContentProtection(requested)
      const status = privacyMode.status(win)
      const result = { ...status, error: !!status.error || status.enabled !== requested }
      sendIPCToWindow(win, 'privacy-mode-toggled', result)
      return result
    } catch (error) {
      console.warn('Could not change screen share privacy:', error.message)
      const result = { ...privacyMode.status(win), error: true }
      sendIPCToWindow(win, 'privacy-mode-toggled', result)
      return result
    }
  }
}

function capturePrivacyWindow (event) {
  if (event.senderFrame !== event.sender.mainFrame) return null
  return windows.windowFromContents(event.sender)?.win
}

ipc.handle('privacy-toggle', event => privacyMode.toggle(capturePrivacyWindow(event)))
ipc.handle('privacy-status', event => privacyMode.status(capturePrivacyWindow(event)))
