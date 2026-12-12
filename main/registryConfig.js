var regedit = require('regedit')

var installPath = process.execPath

var keysToCreate = [
  'HKCU\\Software\\Classes\\HideMyBrowser',
  'HKCU\\Software\\Classes\\HideMyBrowser\\Application',
  'HKCU\\Software\\Classes\\HideMyBrowser\\DefaulIcon',
  'HKCU\\Software\\Classes\\HideMyBrowser\\shell\\open\\command',
  'HKCU\\Software\\Clients\\StartMenuInternet\\HideMyBrowser\\Capabilities\\FileAssociations',
  'HKCU\\Software\\Clients\\StartMenuInternet\\HideMyBrowser\\Capabilities\\StartMenu',
  'HKCU\\Software\\Clients\\StartMenuInternet\\HideMyBrowser\\Capabilities\\URLAssociations',
  'HKCU\\Software\\Clients\\StartMenuInternet\\HideMyBrowser\\DefaultIcon',
  'HKCU\\Software\\Clients\\StartMenuInternet\\HideMyBrowser\\InstallInfo',
  'HKCU\\Software\\Clients\\StartMenuInternet\\HideMyBrowser\\shell\\open\\command'
]

var registryConfig = {
  'HKCU\\Software\\RegisteredApplications': {
    HideMyBrowser: {
      value: 'Software\\Clients\\StartMenuInternet\\HideMyBrowser\\Capabilities',
      type: 'REG_SZ'
    }
  },
  'HKCU\\Software\\Classes\\HideMyBrowser': {
    default: {
      value: 'HideMyBrowser Document',
      type: 'REG_DEFAULT'
    }
  },
  'HKCU\\Software\\Classes\\HideMyBrowser\\Application': {
    ApplicationIcon: {
      value: installPath + ',0',
      type: 'REG_SZ'
    },
    ApplicationName: {
      value: 'HideMyBrowser',
      type: 'REG_SZ'
    },
    AppUserModelId: {
      value: 'HideMyBrowser',
      type: 'REG_SZ'
    }
  },
  'HKCU\\Software\\Classes\\HideMyBrowser\\DefaulIcon': {
    ApplicationIcon: {
      value: installPath + ',0',
      type: 'REG_SZ'
    }
  },
  'HKCU\\Software\\Classes\\HideMyBrowser\\shell\\open\\command': {
    default: {
      value: '"' + installPath + '" "%1"',
      type: 'REG_DEFAULT'
    }
  },
  'HKCU\\Software\\Classes\\.htm\\OpenWithProgIds': {
    HideMyBrowser: {
      value: 'Empty',
      type: 'REG_SZ'
    }
  },
  'HKCU\\Software\\Classes\\.html\\OpenWithProgIds': {
    HideMyBrowser: {
      value: 'Empty',
      type: 'REG_SZ'
    }
  },
  'HKCU\\Software\\Clients\\StartMenuInternet\\HideMyBrowser\\Capabilities\\FileAssociations': {
    '.htm': {
      value: 'HideMyBrowser',
      type: 'REG_SZ'
    },
    '.html': {
      value: 'HideMyBrowser',
      type: 'REG_SZ'
    }
  },
  'HKCU\\Software\\Clients\\StartMenuInternet\\HideMyBrowser\\Capabilities\\StartMenu': {
    StartMenuInternet: {
      value: 'HideMyBrowser',
      type: 'REG_SZ'
    }
  },
  'HKCU\\Software\\Clients\\StartMenuInternet\\HideMyBrowser\\Capabilities\\URLAssociations': {
    http: {
      value: 'HideMyBrowser',
      type: 'REG_SZ'
    },
    https: {
      value: 'HideMyBrowser',
      type: 'REG_SZ'
    }
  },
  'HKCU\\Software\\Clients\\StartMenuInternet\\HideMyBrowser\\DefaultIcon': {
    default: {
      value: installPath + ',0',
      type: 'REG_DEFAULT'
    }
  },
  'HKCU\\Software\\Clients\\StartMenuInternet\\HideMyBrowser\\InstallInfo': {
    IconsVisible: {
      value: 1,
      type: 'REG_DWORD'
    }
  },
  'HKCU\\Software\\Clients\\StartMenuInternet\\HideMyBrowser\\shell\\open\\command': {
    default: {
      value: installPath,
      type: 'REG_DEFAULT'
    }
  }
}

var registryInstaller = {
  install: function () {
    return new Promise(function (resolve, reject) {
      regedit.createKey(keysToCreate, function (err) {
        regedit.putValue(registryConfig, function (err) {
          if (err) {
            reject()
          } else {
            resolve()
          }
        })
      })
    })
  },
  uninstall: function () {
    return new Promise(function (resolve, reject) {
      regedit.deleteKey(keysToCreate, function (err) {
        if (err) {
          reject()
        } else {
          resolve()
        }
      })
    })
  }
}
