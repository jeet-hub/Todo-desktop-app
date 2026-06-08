const { app, BrowserWindow, Tray, Menu, nativeImage, ipcMain, screen } = require('electron');
const path = require('path');
const Store = require('./store');

const store = new Store();

let mainWindow = null;
let tray       = null;

// ── Create Window ───────────────────────────────────────
function createWindow() {
  const savedBounds = store.get('windowBounds') || { width: 370, height: 600 };
  const savedPos    = store.get('windowPos');
  const { width: sw, height: sh } = screen.getPrimaryDisplay().workAreaSize;

  const winX = savedPos ? savedPos.x : sw - 390;
  const winY = savedPos ? savedPos.y : 30;

  mainWindow = new BrowserWindow({
    width:           savedBounds.width,
    height:          savedBounds.height,
    x:               winX,
    y:               winY,
    minWidth:        320,
    minHeight:       420,
    maxWidth:        500,
    frame:           false,          // Frameless — custom title bar
    transparent:     true,
    vibrancy:        'under-window', // macOS blur effect
    visualEffectState: 'active',
    alwaysOnTop:     true,
    skipTaskbar:     false,
    resizable:       true,
    hasShadow:       true,
    show:            false,
    webPreferences: {
      nodeIntegration:    true,
      contextIsolation:   false,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Save position on move
  mainWindow.on('moved', () => {
    const [x, y] = mainWindow.getPosition();
    store.set('windowPos', { x, y });
  });

  // Save size on resize
  mainWindow.on('resized', () => {
    const [width, height] = mainWindow.getSize();
    store.set('windowBounds', { width, height });
  });

  mainWindow.on('closed', () => { mainWindow = null; });
}

// ── Tray Icon ───────────────────────────────────────────
function createTray() {
  // Use a simple 16x16 PNG fallback (data URI converted to nativeImage)
  const trayIcon = nativeImage.createFromDataURL(getTrayIconDataURL());
  tray = new Tray(trayIcon);
  tray.setToolTip('Sticky Todo');

  const contextMenu = Menu.buildFromTemplate([
    { label: 'Show / Hide', click: toggleWindow },
    { label: 'Always on Top', type: 'checkbox', checked: true,
      click: (item) => mainWindow && mainWindow.setAlwaysOnTop(item.checked) },
    { type: 'separator' },
    { label: 'Quit Sticky Todo', click: () => app.quit() }
  ]);

  tray.setContextMenu(contextMenu);
  tray.on('click', toggleWindow);
}

function toggleWindow() {
  if (!mainWindow) return createWindow();
  if (mainWindow.isVisible()) {
    mainWindow.hide();
  } else {
    mainWindow.show();
    mainWindow.focus();
  }
}

// ── IPC Handlers ────────────────────────────────────────
ipcMain.on('window-minimize',    () => mainWindow && mainWindow.minimize());
ipcMain.on('window-close',       () => mainWindow && mainWindow.hide());
ipcMain.on('window-toggle-top',  (e, val) => mainWindow && mainWindow.setAlwaysOnTop(val));
ipcMain.on('window-start-drag',  () => { /* handled by frameless drag */ });

ipcMain.handle('get-store',      (e, key)      => store.get(key));
ipcMain.handle('set-store',      (e, key, val) => store.set(key, val));

// ── App Lifecycle ────────────────────────────────────────
app.whenReady().then(() => {
  createWindow();
  createTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    // Don't quit — keep tray alive
  }
});

// Keep running when all windows are closed (tray app)
app.on('before-quit', () => { mainWindow && mainWindow.destroy(); });

// ── Tiny SVG tray icon ──────────────────────────────────
function getTrayIconDataURL() {
  // 16x16 transparent PNG with a checkmark (base64)
  return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAABHNCSVQICAgIfAhkiAAAAAlwSFlzAAAAdgAAAHYBTnsmCAAAABl0RVh0U29mdHdhcmUAd3d3Lmlua3NjYXBlLm9yZ5vuPBoAAAFESURBVDiNpZOxSgNBEIa/3b27XBIhFoJYiI2VhVjYqK/gA/gAvoGNL2BhZWFhIVj4ChYWFhYWFhYWggQJBBIScpvd3RlrkksuuZDCgWVn5vv/mdn9oZSSSimllFJKKaWUUkoppZRSSqm1BqCUIqVESkkIgRCCEAKlFCklxhiMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4wxxhhjjDHGGGOMMcYYY4z5BzBxIe8E8Sb8AAAAAElFTkSuQmCC';
}
