var regedit = require('regedit')

var installPath = process.execPath

var keysToCreate = [
  'HKCU\\Software\\Classes\\Maara',
  'HKCU\\Software\\Classes\\Maara\\Application',
  'HKCU\\Software\\Classes\\Maara\\DefaulIcon',
  'HKCU\\Software\\Classes\\Maara\\shell\\open\\command',
  'HKCU\\Software\\Clients\\StartMenuInternet\\Maara\\Capabilities\\FileAssociations',
  'HKCU\\Software\\Clients\\StartMenuInternet\\Maara\\Capabilities\\StartMenu',
  'HKCU\\Software\\Clients\\StartMenuInternet\\Maara\\Capabilities\\URLAssociations',
  'HKCU\\Software\\Clients\\StartMenuInternet\\Maara\\DefaultIcon',
  'HKCU\\Software\\Clients\\StartMenuInternet\\Maara\\InstallInfo',
  'HKCU\\Software\\Clients\\StartMenuInternet\\Maara\\shell\\open\\command'
]

var registryConfig = {
  'HKCU\\Software\\RegisteredApplications': {
    Maara: {
      value: 'Software\\Clients\\StartMenuInternet\\Maara\\Capabilities',
      type: 'REG_SZ'
    }
  },
  'HKCU\\Software\\Classes\\Maara': {
    default: {
      value: 'Maara Browser Document',
      type: 'REG_DEFAULT'
    }
  },
  'HKCU\\Software\\Classes\\Maara\\Application': {
    ApplicationIcon: {
      value: installPath + ',0',
      type: 'REG_SZ'
    },
    ApplicationName: {
      value: 'Maara',
      type: 'REG_SZ'
    },
    AppUserModelId: {
      value: 'Maara',
      type: 'REG_SZ'
    }
  },
  'HKCU\\Software\\Classes\\Maara\\DefaulIcon': {
    ApplicationIcon: {
      value: installPath + ',0',
      type: 'REG_SZ'
    }
  },
  'HKCU\\Software\\Classes\\Maara\\shell\\open\\command': {
    default: {
      value: '"' + installPath + '" "%1"',
      type: 'REG_DEFAULT'
    }
  },
  'HKCU\\Software\\Classes\\.htm\\OpenWithProgIds': {
    Maara: {
      value: 'Empty',
      type: 'REG_SZ'
    }
  },
  'HKCU\\Software\\Classes\\.html\\OpenWithProgIds': {
    Maara: {
      value: 'Empty',
      type: 'REG_SZ'
    }
  },
  'HKCU\\Software\\Clients\\StartMenuInternet\\Maara\\Capabilities\\FileAssociations': {
    '.htm': {
      value: 'Maara',
      type: 'REG_SZ'
    },
    '.html': {
      value: 'Maara',
      type: 'REG_SZ'
    }
  },
  'HKCU\\Software\\Clients\\StartMenuInternet\\Maara\\Capabilities\\StartMenu': {
    StartMenuInternet: {
      value: 'Maara',
      type: 'REG_SZ'
    }
  },
  'HKCU\\Software\\Clients\\StartMenuInternet\\Maara\\Capabilities\\URLAssociations': {
    http: {
      value: 'Maara',
      type: 'REG_SZ'
    },
    https: {
      value: 'Maara',
      type: 'REG_SZ'
    }
  },
  'HKCU\\Software\\Clients\\StartMenuInternet\\Maara\\DefaultIcon': {
    default: {
      value: installPath + ',0',
      type: 'REG_DEFAULT'
    }
  },
  'HKCU\\Software\\Clients\\StartMenuInternet\\Maara\\InstallInfo': {
    IconsVisible: {
      value: 1,
      type: 'REG_DWORD'
    }
  },
  'HKCU\\Software\\Clients\\StartMenuInternet\\Maara\\shell\\open\\command': {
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
