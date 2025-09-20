function isNightTime () {
  var hours = new Date().getHours()
  return (hours > 21 || hours < 6)
}

var themeInterval = null

function themeSettingsChanged (value) {
  /*
        Force dark mode always - ignoring user preferences
        */
  clearInterval(themeInterval)
  
  // Always force dark mode
  nativeTheme.themeSource = 'dark'
}

app.on('ready', function () {
  settings.listen('darkMode', themeSettingsChanged)

  if (settings.get('darkThemeIsActive') !== nativeTheme.shouldUseDarkColors) {
    settings.set('darkThemeIsActive', nativeTheme.shouldUseDarkColors)
  }

  nativeTheme.on('updated', function () {
    settings.set('darkThemeIsActive', nativeTheme.shouldUseDarkColors)
  })
})
