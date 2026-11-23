const { app, BrowserWindow, Menu, Tray, nativeImage, globalShortcut, shell } = require('electron');
const path = require('path');

let mainWindow;
let tray;
let isQuitting = false;

const isMac = process.platform === 'darwin';
const isWin = process.platform === 'win32';

function buildAppMenu() {
  const template = [
    ...(isMac ? [{
      label: app.name || 'VMusic',
      submenu: [
        { role: 'about', label: 'About VMusic' },
        { type: 'separator' },
        {
          label: 'Check for Updates...',
          click: () => {
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.executeJavaScript('window.VMusicAutoUpdate?.checkForUpdates?.() || console.log("Checking updates...")');
            }
          }
        },
        { type: 'separator' },
        { role: 'services' },
        { type: 'separator' },
        { role: 'hide', label: 'Hide VMusic', accelerator: 'Cmd+H' },
        { role: 'hideOthers', label: 'Hide Others', accelerator: 'Cmd+Alt+H' },
        { role: 'unhide', label: 'Show All' },
        { type: 'separator' },
        {
          label: 'Quit VMusic',
          accelerator: 'Cmd+Q',
          click: () => {
            isQuitting = true;
            app.quit();
          }
        }
      ]
    }] : []),
    {
      label: 'Edit',
      submenu: [
        { role: 'undo', accelerator: 'CmdOrCtrl+Z' },
        { role: 'redo', accelerator: isMac ? 'Shift+Cmd+Z' : 'Ctrl+Y' },
        { type: 'separator' },
        { role: 'cut', accelerator: 'CmdOrCtrl+X' },
        { role: 'copy', accelerator: 'CmdOrCtrl+C' },
        { role: 'paste', accelerator: 'CmdOrCtrl+V' },
        { role: 'selectAll', accelerator: 'CmdOrCtrl+A' },
        { type: 'separator' },
        {
          label: 'Search Music',
          accelerator: 'CmdOrCtrl+F',
          click: () => {
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.executeJavaScript(
                'window.AuraSearch?.focus?.() || document.getElementById("search-input")?.focus?.()'
              );
            }
          }
        }
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload', accelerator: 'CmdOrCtrl+R' },
        { role: 'forceReload', accelerator: 'Shift+CmdOrCtrl+R' },
        { role: 'toggleDevTools', accelerator: isMac ? 'Alt+Command+I' : 'Ctrl+Shift+I' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen', accelerator: isMac ? 'Ctrl+Command+F' : 'F11' }
      ]
    },
    {
      label: 'Playback',
      submenu: [
        {
          label: 'Play / Pause',
          accelerator: 'Space',
          click: () => {
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.executeJavaScript('window.AuraPlayer?.toggle?.()');
            }
          }
        },
        {
          label: 'Next Track',
          accelerator: 'CmdOrCtrl+Right',
          click: () => {
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.executeJavaScript('window.AuraPlayer?.next?.()');
            }
          }
        },
        {
          label: 'Previous Track',
          accelerator: 'CmdOrCtrl+Left',
          click: () => {
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.executeJavaScript('window.AuraPlayer?.prev?.()');
            }
          }
        }
      ]
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize', accelerator: 'CmdOrCtrl+M' },
        { role: 'zoom' },
        {
          label: 'Close Window',
          accelerator: 'CmdOrCtrl+W',
          click: () => {
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.hide();
            }
          }
        },
        ...(isMac ? [
          { type: 'separator' },
          { role: 'front', label: 'Bring All to Front' }
        ] : [])
      ]
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'VMusic on GitHub',
          click: async () => {
            await shell.openExternal('https://github.com/viralvaghela/vmusic');
          }
        },
        {
          label: 'Check for Updates...',
          click: () => {
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.executeJavaScript('window.VMusicAutoUpdate?.checkForUpdates?.()');
            }
          }
        },
        { type: 'separator' },
        {
          label: 'About VMusic',
          click: () => {
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.executeJavaScript('alert("VMusic by VD\\nHigh-fidelity music streaming & player.")');
            }
          }
        }
      ]
    }
  ];

  return Menu.buildFromTemplate(template);
}

function createWindow() {
  const iconFile = isWin ? 'icon.jpg' : 'icon.svg';

  // macOS window with hiddenInset transparent titlebar, traffic lights, and native vibrancy
  const windowConfig = {
    title: 'V Music by VD',
    width: 1280,
    height: 850,
    minWidth: 1000,
    minHeight: 700,
    backgroundColor: isMac ? '#00000000' : '#0a0a0f',
    icon: path.join(__dirname, 'assets', iconFile),
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 16, y: 16 },
    vibrancy: 'under-window',
    visualEffectState: 'active',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      backgroundThrottling: false // Keep audio playing when minimized
    }
  };

  // If running on non-macOS platforms, remove macOS-specific window frame keys
  if (!isMac) {
    delete windowConfig.titleBarStyle;
    delete windowConfig.trafficLightPosition;
    delete windowConfig.vibrancy;
    delete windowConfig.visualEffectState;
  }

  mainWindow = new BrowserWindow(windowConfig);

  mainWindow.loadFile('index.html');

  // macOS native Application Menu
  const appMenu = buildAppMenu();
  if (isMac) {
    Menu.setApplicationMenu(appMenu);
  } else {
    Menu.setApplicationMenu(null);
  }

  // Handle window close
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
}

function registerMediaShortcuts() {
  try {
    globalShortcut.register('MediaPlayPause', () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.executeJavaScript('window.AuraPlayer?.toggle?.()');
      }
    });
    globalShortcut.register('MediaNextTrack', () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.executeJavaScript('window.AuraPlayer?.next?.()');
      }
    });
    globalShortcut.register('MediaPreviousTrack', () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.executeJavaScript('window.AuraPlayer?.prev?.()');
      }
    });
  } catch (err) {
    console.warn('Global media shortcuts registration error:', err);
  }
}

function createTray() {
  const iconFile = isWin ? 'icon.jpg' : 'icon.svg';
  const iconPath = path.join(__dirname, 'assets', iconFile);
  const icon = nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 });
  tray = new Tray(icon);

  const contextMenu = Menu.buildFromTemplate([
    { label: 'Open VMusic', click: () => {
      if (mainWindow) {
        mainWindow.show();
        mainWindow.focus();
      }
    }},
    { type: 'separator' },
    {
      label: 'Play / Pause',
      click: () => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.executeJavaScript('window.AuraPlayer?.toggle?.()');
        }
      }
    },
    {
      label: 'Next Track',
      click: () => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.executeJavaScript('window.AuraPlayer?.next?.()');
        }
      }
    },
    {
      label: 'Previous Track',
      click: () => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.executeJavaScript('window.AuraPlayer?.prev?.()');
        }
      }
    },
    { type: 'separator' },
    { label: 'Quit', click: () => {
      isQuitting = true;
      app.quit();
    }}
  ]);

  tray.setToolTip('VMusic');
  tray.setContextMenu(contextMenu);
  tray.on('double-click', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

app.whenReady().then(() => {
  createWindow();
  createTray();
  registerMediaShortcuts();
});

app.on('before-quit', () => {
  isQuitting = true;
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    // Keep running in tray for Windows/Linux
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  } else if (mainWindow) {
    mainWindow.show();
    mainWindow.focus();
  }
});
