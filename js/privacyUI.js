const { ipcRenderer } = require('electron')

function initializePrivacyUI () {
  const button = document.getElementById('capture-privacy-button')
  const icon = button.querySelector('i')
  const label = button.querySelector('span')
  const message = document.getElementById('capture-privacy-message')
  const shortcut = window.platformType === 'mac' ? '⌘ Shift H' : 'Ctrl Shift H'
  let pending = false
  let supported = false

  function render (status) {
    supported = status.supported
    button.disabled = !supported
    button.dataset.state = !supported ? 'unavailable' : status.error ? 'error' : status.enabled ? 'protected' : 'visible'
    button.setAttribute('aria-pressed', String(status.enabled))
    label.textContent = !supported ? 'Unavailable' : status.error ? 'Retry' : status.enabled ? 'Protected' : 'Visible'
    icon.className = status.enabled ? 'i carbon:view-off' : 'i carbon:view'
    button.title = supported
      ? (status.enabled
          ? 'Capture protection is on. Check your share preview. Toggle with ' + shortcut + '.'
          : 'Exclude this window from supported screen captures (' + shortcut + ')')
      : 'Screen share privacy is unavailable on this platform'
    if (status.reason === 'sharing') button.title = 'Stop sharing before protecting this window'
    message.textContent = status.reason === 'sharing'
      ? 'Stop sharing before protecting this window.'
      : status.error
      ? 'Could not confirm the requested privacy change. Check your share preview.'
      : status.enabled
        ? 'Capture protection is on. Check your share preview.'
        : ''
    message.hidden = !message.textContent
  }

  button.addEventListener('click', async function () {
    if (pending || !supported) return
    pending = true
    try {
      render(await ipcRenderer.invoke('privacy-toggle'))
    } catch (error) {
      console.warn('Screen share privacy request failed:', error)
      button.dataset.state = 'error'
      label.textContent = 'Retry'
      message.textContent = 'Could not confirm the privacy change. Check your share preview.'
      message.hidden = false
    } finally {
      pending = false
    }
  })

  ipcRenderer.on('privacy-mode-toggled', (event, status) => render(status))
  ipcRenderer.invoke('privacy-status').then(render).catch(() => {
    render({ supported: false, enabled: false, error: true })
  })
}

module.exports = { initializePrivacyUI }
