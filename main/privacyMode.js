// Using globally available electron modules from main.js

class MaaraPrivacyMode {
  constructor() {
    this.isPrivacyEnabled = false
    this.mainWindow = null
    this.originalWindowSettings = {}
    this.isHidden = false
    this.wasMaximized = false
  }

  init(window) {
    this.mainWindow = window
    this.saveOriginalSettings()
  }

  saveOriginalSettings() {
    if (!this.mainWindow) return
    
    this.originalWindowSettings = {
      title: this.mainWindow.getTitle(),
      alwaysOnTop: this.mainWindow.isAlwaysOnTop(),
      skipTaskbar: false, // Default value since isSkipTaskbar() doesn't exist
      opacity: this.mainWindow.getOpacity()
    }
  }

  togglePrivacyMode() {
    this.isPrivacyEnabled = !this.isPrivacyEnabled
    
    if (this.isPrivacyEnabled) {
      this.enablePrivacyMode()
    } else {
      this.disablePrivacyMode()
    }

    // Notify renderer process
    if (this.mainWindow && getWindowWebContents(this.mainWindow)) {
      getWindowWebContents(this.mainWindow).send('privacy-mode-toggled', this.isPrivacyEnabled)
    }
    
    return this.isPrivacyEnabled
  }

  enablePrivacyMode() {
    if (!this.mainWindow) return
    
    console.log('🔒 Maara Privacy Mode: ENABLED')

    // Method 1: Content Protection (prevents screenshots)
    this.mainWindow.setContentProtection(true)
    
    // Method 2: Hide from screen capture applications
    if (process.platform === 'win32') {
      // Windows: Exclude from capture
      this.setWindowsExcludeFromCapture()
    } else if (process.platform === 'darwin') {
      // macOS: Set window sharing to none
      this.setMacOSWindowSharing(false)
    }

    // Method 3: Advanced stealth settings
    this.mainWindow.setAlwaysOnTop(true, 'screen-saver', 1)
    this.mainWindow.setVisibleOnAllWorkspaces(true)
    
    // Try to set skip taskbar if the method exists
    if (typeof this.mainWindow.setSkipTaskbar === 'function') {
      this.mainWindow.setSkipTaskbar(true)
    }
    
    // Update title with privacy indicator
    this.mainWindow.setTitle(`🔒 ${this.originalWindowSettings.title} (Privacy Mode)`)
    
    // Slight transparency to indicate privacy mode
    this.mainWindow.setOpacity(0.98)

    // Update application menu with privacy indicator
    this.updateMenu(true)
  }

  disablePrivacyMode() {
    if (!this.mainWindow) return
    
    console.log('🔓 Maara Privacy Mode: DISABLED')

    // Restore all settings
    this.mainWindow.setContentProtection(false)
    this.mainWindow.setAlwaysOnTop(this.originalWindowSettings.alwaysOnTop)
    this.mainWindow.setVisibleOnAllWorkspaces(false)
    
    // Restore skip taskbar if the method exists
    if (typeof this.mainWindow.setSkipTaskbar === 'function') {
      this.mainWindow.setSkipTaskbar(this.originalWindowSettings.skipTaskbar)
    }
    
    this.mainWindow.setTitle(this.originalWindowSettings.title)
    this.mainWindow.setOpacity(this.originalWindowSettings.opacity)

    // Platform-specific restore
    if (process.platform === 'win32') {
      this.setWindowsExcludeFromCapture(false)
    } else if (process.platform === 'darwin') {
      this.setMacOSWindowSharing(true)
    }

    // Update application menu to remove privacy indicator
    this.updateMenu(false)
  }

  setWindowsExcludeFromCapture(exclude = true) {
    if (process.platform === 'win32') {
      try {
        // This uses Windows API WDA_EXCLUDEFROMCAPTURE
        const hwnd = this.mainWindow.getNativeWindowHandle()
        const WDA_EXCLUDEFROMCAPTURE = exclude ? 0x00000011 : 0x00000000
        
        // Note: You may need to add a native module for this
        // For now, this is the structure - implement with node-ffi-napi if needed
        console.log(`Windows: Setting display affinity for window ${hwnd}`)
      } catch (error) {
        console.warn('Windows privacy mode warning:', error.message)
      }
    }
  }

  setMacOSWindowSharing(allow = true) {
    if (process.platform === 'darwin') {
      try {
        // This sets NSWindowSharingNone on macOS
        // Implementation requires Objective-C bridge
        console.log(`macOS: Setting window sharing to ${allow ? 'allow' : 'none'}`)
      } catch (error) {
        console.warn('macOS privacy mode warning:', error.message)
      }
    }
  }

  updateMenu(privacyEnabled) {
    // Get current application menu
    const currentMenu = Menu.getApplicationMenu()
    if (!currentMenu) return

    // Find or create privacy menu
    const template = currentMenu.items.map(item => {
      // Convert MenuItem to template object
      const menuItem = {
        label: item.label,
        role: item.role,
        type: item.type,
        sublabel: item.sublabel,
        accelerator: item.accelerator,
        icon: item.icon,
        enabled: item.enabled,
        visible: item.visible,
        checked: item.checked,
        submenu: item.submenu ? item.submenu.items.map(subItem => ({
          label: subItem.label,
          role: subItem.role,
          type: subItem.type,
          accelerator: subItem.accelerator,
          enabled: subItem.enabled,
          visible: subItem.visible,
          checked: subItem.checked,
          click: subItem.click
        })) : undefined,
        click: item.click
      }

      return menuItem
    })

    // Add privacy menu if it doesn't exist
    let privacyMenuExists = false
    template.forEach(item => {
      if (item.label && item.label.includes('Privacy')) {
        privacyMenuExists = true
        // Update privacy menu
        if (item.submenu) {
          item.submenu.forEach(subItem => {
            if (subItem.label && subItem.label.includes('Toggle Screen Privacy Mode')) {
              subItem.label = privacyEnabled ? '🔓 Disable Screen Privacy Mode' : '🔒 Enable Screen Privacy Mode'
            }
          })
        }
      }
    })

    if (!privacyMenuExists) {
      // Add privacy menu before the last menu item (usually Help)
      const privacyMenu = {
        label: '🔒 Privacy',
        submenu: [
          {
            label: privacyEnabled ? '🔓 Disable Screen Privacy Mode' : '🔒 Enable Screen Privacy Mode',
            accelerator: 'CmdOrCtrl+Shift+\\',
            click: () => {
              const enabled = this.togglePrivacyMode()
              console.log(`Privacy mode ${enabled ? 'enabled' : 'disabled'}`)
            }
          },
          { type: 'separator' },
          {
            label: 'Privacy Mode Help',
            click: () => {
              this.showPrivacyHelp()
            }
          }
        ]
      }

      template.splice(-1, 0, privacyMenu)
    }

    // Rebuild and set the menu
    Menu.setApplicationMenu(Menu.buildFromTemplate(template))
  }

  setupIPC() {
    ipc.handle('privacy-toggle', () => this.togglePrivacyMode())
    ipc.handle('privacy-status', () => this.isPrivacyEnabled)
    ipc.handle('browser-hide-toggle', () => this.toggleBrowserVisibility())
    
    ipc.on('privacy-mode-request', (event, enable) => {
      if (enable !== this.isPrivacyEnabled) {
        this.togglePrivacyMode()
      }
    })
  }

  showPrivacyHelp() {
    const helpContent = `
Maara Browser Privacy Mode

When enabled, this feature:
• Prevents screenshots and screen recordings
• Hides browser from screen sharing apps (Zoom, Teams, Meet)
• Makes window invisible to most capture software
• Adds visual privacy indicator

Keyboard Shortcut: Ctrl+Shift+\\ (Cmd+Shift+\\ on Mac)

Note: Some advanced screen capture tools may still detect the window.
    `.trim()

    if (this.mainWindow && getWindowWebContents(this.mainWindow)) {
      getWindowWebContents(this.mainWindow).send('show-privacy-help', helpContent)
    }
  }

  toggleBrowserVisibility() {
    if (!this.mainWindow) return false
    
    if (this.isHidden) {
      this.showBrowser()
    } else {
      this.hideBrowser()
    }
    
    return this.isHidden
  }

  hideBrowser() {
    if (!this.mainWindow || this.isHidden) return
    
    console.log('🫥 Hiding Maara Browser')
    
    // Save current state
    this.wasMaximized = this.mainWindow.isMaximized()
    
    // Hide the window
    this.mainWindow.hide()
    this.isHidden = true
    
    // Minimize to system tray behavior
    if (process.platform === 'darwin') {
      // On macOS, hide from dock
      app.dock?.hide()
    }
  }

  showBrowser() {
    if (!this.mainWindow || !this.isHidden) return
    
    console.log('👁️ Showing Maara Browser')
    
    // Show the window
    this.mainWindow.show()
    
    // Restore maximized state if it was maximized
    if (this.wasMaximized) {
      this.mainWindow.maximize()
    }
    
    // Focus the window
    this.mainWindow.focus()
    this.isHidden = false
    
    // Show in dock on macOS
    if (process.platform === 'darwin') {
      app.dock?.show()
    }
  }

  // Method to be called when window is being destroyed
  cleanup() {
    if (this.isPrivacyEnabled) {
      this.disablePrivacyMode()
    }
    
    // Make sure browser is visible when closing
    if (this.isHidden) {
      this.showBrowser()
    }
  }
}

// Create a global instance
const privacyMode = new MaaraPrivacyMode()

// Set up IPC handlers immediately since main.js has already loaded
privacyMode.setupIPC()

// Register global keyboard shortcuts
function registerGlobalShortcuts() {
  const { globalShortcut } = require('electron')
  
  // Register Ctrl+Shift+H for hide/unhide browser
  globalShortcut.register('CommandOrControl+Shift+H', () => {
    privacyMode.toggleBrowserVisibility()
  })
  
  console.log('🔑 Global shortcuts registered: Ctrl+Shift+H (Hide/Unhide Browser)')
}

// Register shortcuts when app is ready
if (app.isReady()) {
  registerGlobalShortcuts()
} else {
  app.once('ready', registerGlobalShortcuts)
}

// Unregister shortcuts when app is quitting
app.on('will-quit', () => {
  const { globalShortcut } = require('electron')
  globalShortcut.unregisterAll()
})

module.exports = privacyMode
