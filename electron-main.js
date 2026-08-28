const { app, BrowserWindow, Menu, Tray, nativeImage } = require('electron');
const path = require('path');

let mainWindow;
let tray;
let isQuitting = false;

function createWindow() {
  const isWin = process.platform === 'win32';
  const iconFile = isWin ? 'icon.jpg' : 'icon.svg';

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 850,
    minWidth: 1000,
    minHeight: 700,
    backgroundColor: '#0a0a0f',
    icon: path.join(__dirname, 'assets', iconFile),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      backgroundThrottling: false // Keep audio playing when minimized
    }
  });

  mainWindow.loadFile('index.html');
  Menu.setApplicationMenu(null);

  // Handle window close
  mainWindow.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
}

function createTray() {
  const isWin = process.platform === 'win32';
  const iconFile = isWin ? 'icon.jpg' : 'icon.svg';
  const iconPath = path.join(__dirname, 'assets', iconFile);
  const icon = nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 });
  tray = new Tray(icon);
  
  const contextMenu = Menu.buildFromTemplate([
    { label: 'Open VMusic', click: () => mainWindow.show() },
    { type: 'separator' },
    { label: 'Quit', click: () => {
      isQuitting = true;
      app.quit();
    }}
  ]);

  tray.setToolTip('VMusic');
  tray.setContextMenu(contextMenu);
  tray.on('double-click', () => mainWindow.show());

  // Media Keys support
  const { globalShortcut } = require('electron');
  globalShortcut.register('MediaPlayPause', () => {
    mainWindow.webContents.executeJavaScript('window.AuraPlayer.toggle()');
  });
  globalShortcut.register('MediaNextTrack', () => {
    mainWindow.webContents.executeJavaScript('window.AuraPlayer.next()');
  });
  globalShortcut.register('MediaPreviousTrack', () => {
    mainWindow.webContents.executeJavaScript('window.AuraPlayer.prev()');
  });
}

app.whenReady().then(() => {
  createWindow();
  createTray();
});

app.on('before-quit', () => {
  isQuitting = true;
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    // We don't quit here anymore because of Tray
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  } else {
    mainWindow.show();
  }
});
