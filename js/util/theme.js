if (typeof require !== 'undefined') {
  var settings = require('util/settings/settings.js')
}

function enableDarkMode () {
  document.body.classList.add('dark-mode')
  window.isDarkMode = true
  requestAnimationFrame(function () {
    window.dispatchEvent(new CustomEvent('themechange'))
  })
}

function disableDarkMode () {
  document.body.classList.remove('dark-mode')
  window.isDarkMode = false
  requestAnimationFrame(function () {
    window.dispatchEvent(new CustomEvent('themechange'))
  })
}

function initialize () {
  // Always enable dark mode regardless of settings
  enableDarkMode()
  
  function themeChanged (value) {
    // Force dark mode always
    enableDarkMode()
  }
  settings.listen('darkThemeIsActive', themeChanged)
}

if (typeof module !== 'undefined') {
  module.exports = { initialize }
} else {
  initialize()
}
