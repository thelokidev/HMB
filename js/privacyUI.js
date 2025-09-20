const { ipcRenderer } = require('electron')

class MaaraPrivacyUI {
  constructor() {
    this.indicator = null
    this.isActive = false
    this.init()
  }

  init() {
    this.createIndicator()
    this.setupEventListeners()
    this.injectStyles()
  }

  createIndicator() {
    this.indicator = document.createElement('div')
    this.indicator.id = 'maara-privacy-indicator'
    this.indicator.innerHTML = `
      <div class="privacy-button">
        <div class="privacy-dot"></div>
      </div>
      <div class="privacy-pulse"></div>
    `
    
    this.indicator.style.display = 'none'
    document.body.appendChild(this.indicator)

    // Click to disable privacy mode
    this.indicator.onclick = () => {
      ipcRenderer.send('privacy-mode-request', false)
    }
  }

  injectStyles() {
    const style = document.createElement('style')
    style.textContent = `
      #maara-privacy-indicator {
        position: fixed !important;
        top: 60px !important;
        right: 15px !important;
        z-index: 2147483647 !important;
        width: 40px !important;
        height: 40px !important;
        user-select: none !important;
        cursor: pointer !important;
        animation: privacyFloat 3s ease-in-out infinite !important;
      }

      .privacy-button {
        position: relative !important;
        width: 40px !important;
        height: 40px !important;
        border-radius: 50% !important;
        background: linear-gradient(135deg, #ff3b30, #e60026) !important;
        box-shadow: 
          0 6px 20px rgba(255, 59, 48, 0.4),
          0 3px 10px rgba(255, 59, 48, 0.3),
          inset 0 1px 3px rgba(255, 255, 255, 0.2) !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        transition: all 0.3s ease !important;
        border: 2px solid rgba(255, 255, 255, 0.4) !important;
      }

      .privacy-button:hover {
        transform: scale(1.05) !important;
        box-shadow: 
          0 10px 30px rgba(255, 59, 48, 0.5),
          0 6px 15px rgba(255, 59, 48, 0.4),
          inset 0 2px 4px rgba(255, 255, 255, 0.3) !important;
      }

      .privacy-button:active {
        transform: scale(0.95) !important;
        box-shadow: 
          0 4px 15px rgba(255, 59, 48, 0.6),
          inset 0 2px 8px rgba(0, 0, 0, 0.2) !important;
      }

      .privacy-dot {
        width: 12px !important;
        height: 12px !important;
        border-radius: 50% !important;
        background: rgba(255, 255, 255, 0.95) !important;
        animation: privacyPulse 2s ease-in-out infinite !important;
        box-shadow: 0 0 6px rgba(255, 255, 255, 0.6) !important;
      }

      .privacy-pulse {
        position: absolute !important;
        top: -6px !important;
        left: -6px !important;
        right: -6px !important;
        bottom: -6px !important;
        border: 2px solid rgba(255, 59, 48, 0.5) !important;
        border-radius: 50% !important;
        animation: privacyRing 2.5s ease-out infinite !important;
      }

      @keyframes privacyFloat {
        0%, 100% { transform: translateY(0px) scale(1); }
        50% { transform: translateY(-3px) scale(1.02); }
      }

      @keyframes privacyPulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.7; }
      }

      @keyframes privacyRing {
        0% { transform: scale(1); opacity: 1; }
        100% { transform: scale(1.2); opacity: 0; }
      }

      /* Hide indicator when printing */
      @media print {
        #maara-privacy-indicator { display: none !important; }
      }

      /* Privacy mode active state for body */
      .maara-privacy-active {
        filter: contrast(1.1) brightness(0.95);
      }

      .maara-privacy-active::before {
        content: '';
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(255, 59, 48, 0.02);
        pointer-events: none;
        z-index: 999999; /* Reduced z-index to not interfere with tab bar */
      }

      /* Ensure tab bar remains visible in privacy mode */
      .maara-privacy-active #navbar {
        z-index: 1000000 !important;
        backdrop-filter: var(--glass-blur) !important;
        -webkit-backdrop-filter: var(--glass-blur) !important;
      }

      /* Turn menu button red during privacy mode */
      .maara-privacy-active #menu-button {
        color: #ff3b30 !important;
        background: rgba(255, 59, 48, 0.15) !important;
        border-color: rgba(255, 59, 48, 0.4) !important;
        box-shadow: 0 0 12px rgba(255, 59, 48, 0.3) !important;
        cursor: context-menu !important;
        position: relative !important;
      }

      .maara-privacy-active #menu-button:hover {
        color: #ffffff !important;
        background: rgba(255, 59, 48, 0.9) !important;
        border-color: rgba(255, 59, 48, 1) !important;
        box-shadow: 0 0 20px rgba(255, 59, 48, 0.5) !important;
        transform: scale(1.05) !important;
      }

      .maara-privacy-active #menu-button::after {
        content: '🔒' !important;
        position: absolute !important;
        top: -8px !important;
        right: -8px !important;
        font-size: 10px !important;
        background: #ff3b30 !important;
        border-radius: 50% !important;
        width: 16px !important;
        height: 16px !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        animation: privacyPulse 2s ease-in-out infinite !important;
      }
    `
    document.head.appendChild(style)
  }

  setupEventListeners() {
    // Listen for privacy mode changes from main process
    ipcRenderer.on('privacy-mode-toggled', (event, isEnabled) => {
      this.updateIndicator(isEnabled)
    })

    ipcRenderer.on('show-privacy-help', (event, helpText) => {
      alert(helpText)
    })

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      // Ctrl+Shift+\ for privacy mode toggle
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.code === 'Backslash') {
        e.preventDefault()
        ipcRenderer.invoke('privacy-toggle').catch(err => {
          console.warn('Privacy toggle failed:', err)
          // Fallback to send method
          ipcRenderer.send('privacy-mode-request', true)
        })
      }
      
      // Ctrl+Shift+H for hide/unhide browser
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.code === 'KeyH') {
        e.preventDefault()
        ipcRenderer.invoke('browser-hide-toggle').catch(err => {
          console.warn('Browser hide toggle failed:', err)
        })
      }
    })

    // Right-click context menu option
    document.addEventListener('contextmenu', (e) => {
      if (e.target.closest('#maara-privacy-indicator')) {
        e.preventDefault()
        this.showContextMenu(e)
      }
    })
  }

  updateIndicator(isActive) {
    this.isActive = isActive
    // Keep the floating indicator hidden - we only use the red menu button now
    this.indicator.style.display = 'none'
    
    // Update document title indicator
    if (isActive) {
      document.title = document.title.includes('🔒') ? document.title : `🔒 ${document.title}`
      document.body.classList.add('maara-privacy-active')
      this.addMenuButtonPrivacyClick()
    } else {
      document.title = document.title.replace('🔒 ', '')
      document.body.classList.remove('maara-privacy-active')
      this.removeMenuButtonPrivacyClick()
    }
  }

  addMenuButtonPrivacyClick() {
    const menuButton = document.getElementById('menu-button')
    if (menuButton && !menuButton.hasAttribute('data-privacy-click')) {
      menuButton.setAttribute('data-privacy-click', 'true')
      menuButton.addEventListener('contextmenu', this.handleMenuButtonRightClick)
      // Add tooltip to indicate right-click to disable
      menuButton.title = 'Right-click to disable Privacy Mode'
    }
  }

  removeMenuButtonPrivacyClick() {
    const menuButton = document.getElementById('menu-button')
    if (menuButton && menuButton.hasAttribute('data-privacy-click')) {
      menuButton.removeAttribute('data-privacy-click')
      menuButton.removeEventListener('contextmenu', this.handleMenuButtonRightClick)
      menuButton.title = ''
    }
  }

  handleMenuButtonRightClick = (e) => {
    if (this.isActive) {
      e.preventDefault()
      e.stopPropagation()
      ipcRenderer.send('privacy-mode-request', false)
    }
  }

  showContextMenu(e) {
    const menu = [
      {
        label: 'Disable Privacy Mode',
        click: () => {
          ipcRenderer.send('privacy-mode-request', false)
        }
      }
    ]
    
    // Show custom context menu (simplified)
    console.log('Privacy mode context menu')
  }
}

// Initialize privacy UI when DOM is ready
function initializePrivacyUI() {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => new MaaraPrivacyUI())
  } else {
    new MaaraPrivacyUI()
  }
}

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { MaaraPrivacyUI, initializePrivacyUI }
}

// Auto-initialize
initializePrivacyUI()
