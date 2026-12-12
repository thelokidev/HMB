const path = require('path')
const statistics = require('js/statistics.js')
const tabEditor = require('navbar/tabEditor.js')
const searchbar = require('searchbar/searchbar.js')

const newTabPage = {
  background: document.getElementById('ntp-background'),
  hasBackground: false,
  picker: document.getElementById('ntp-image-picker'),
  deleteBackground: document.getElementById('ntp-image-remove'),
  imagePath: path.join(window.globalArgs['user-data-path'], 'newTabBackground'),
  blobInstance: null,
  reloadBackground: function () {
    fs.readFile(newTabPage.imagePath, function (err, data) {
      if (newTabPage.blobInstance) {
        URL.revokeObjectURL(newTabPage.blobInstance)
        newTabPage.blobInstance = null
      }
      if (err) {
        newTabPage.background.hidden = true
        newTabPage.hasBackground = false
        document.body.classList.remove('ntp-has-background')
        newTabPage.deleteBackground.hidden = true
      } else {
        const blob = new Blob([data], { type: 'application/octet-binary' })
        const url = URL.createObjectURL(blob)
        newTabPage.blobInstance = url
        newTabPage.background.src = url

        newTabPage.background.hidden = false
        newTabPage.hasBackground = true
        document.body.classList.add('ntp-has-background')
        newTabPage.deleteBackground.hidden = false
      }
    })
  },
  initialize: function () {
    newTabPage.reloadBackground()

    const searchForm = document.getElementById('ntp-search')
    const searchInput = document.getElementById('ntp-search-input')
    searchForm.querySelector('kbd').textContent = window.platformType === 'mac' ? '⌘ L' : 'Ctrl L'
    searchForm.addEventListener('submit', function (event) {
      event.preventDefault()
      const query = searchInput.value.trim()
      if (!query) return
      searchInput.value = ''
      searchbar.openURL(query)
    })

    document.getElementById('ntp-bookmarks').addEventListener('click', function () {
      tabEditor.show(tabs.getSelected(), '!bookmarks ')
    })
    document.getElementById('ntp-history').addEventListener('click', function () {
      tabEditor.show(tabs.getSelected(), '!history ')
    })

    const openNotes = document.getElementById('ntp-open-notes')
    const notes = document.getElementById('ntp-notes')
    const noteText = document.getElementById('ntp-notes-text')
    const noteStatus = document.getElementById('ntp-notes-status')
    const storageKey = 'hidemybrowser.scratchpad'

    function closeNotes () {
      notes.hidden = true
      openNotes.closest('.ntp-home').hidden = false
      openNotes.focus()
    }

    openNotes.addEventListener('click', function () {
      try {
        noteText.value = window.localStorage.getItem(storageKey) || ''
        noteStatus.textContent = 'Stored on this device'
      } catch (error) {
        noteStatus.textContent = 'Local storage is unavailable.'
      }
      tabEditor.hide()
      openNotes.closest('.ntp-home').hidden = true
      notes.hidden = false
      noteText.focus()
    })

    document.getElementById('ntp-close-notes').addEventListener('click', closeNotes)
    noteText.addEventListener('input', function () {
      try {
        window.localStorage.setItem(storageKey, noteText.value)
        noteStatus.textContent = 'Stored on this device'
      } catch (error) {
        noteStatus.textContent = 'This note could not be saved.'
      }
    })
    window.addEventListener('storage', function (event) {
      if (event.key === storageKey) noteText.value = event.newValue || ''
    })

    newTabPage.picker.addEventListener('click', async function () {
      var filePath = await ipc.invoke('showOpenDialog', {
        filters: [
          { name: 'Image files', extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp'] }
        ]
      })

      if (!filePath) {
        return
      }

      await fs.promises.copyFile(filePath[0], newTabPage.imagePath)
      newTabPage.reloadBackground()
    })

    newTabPage.deleteBackground.addEventListener('click', async function () {
      await fs.promises.unlink(newTabPage.imagePath)
      newTabPage.reloadBackground()
    })

    statistics.registerGetter('ntpHasBackground', function () {
      return newTabPage.hasBackground
    })
  }
}

module.exports = newTabPage
