// The desktop app. One window, everything on the disk, no internet needed.
const {app, BrowserWindow, protocol, net, ipcMain, Menu, powerSaveBlocker, session} = require('electron'), path = require('path'), fs = require('fs'), {pathToFileURL} = require('url');
const ROOT = path.join(__dirname, 'game'); app.setName('Brews and Bluegills 2 Online');
protocol.registerSchemesAsPrivileged([{scheme: 'game', privileges: {standard: true, secure: true, supportFetchAPI: true, stream: true}}]);
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required'); app.commandLine.appendSwitch('force_high_performance_gpu'); app.commandLine.appendSwitch('ignore-gpu-blocklist');
if (!app.requestSingleInstanceLock()) app.quit();
let win; const file = path.join(app.getPath('userData'), 'window.json'); let st = {full: true}; try { st = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) {}
const save = () => { try { fs.writeFileSync(file, JSON.stringify({full: win.isFullScreen()})); } catch (e) {} };
function open() {
  win = new BrowserWindow({width: 1280, height: 760, minWidth: 900, minHeight: 562, backgroundColor: '#0b0d10', title: 'Brews and Bluegills 2 Online', icon: path.join(__dirname, 'icon.png'), show: false, fullscreen: !process.env.BB_WINDOW && st.full !== false, autoHideMenuBar: true, webPreferences: {preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, backgroundThrottling: false}});
  win.setMenuBarVisibility(false); win.once('ready-to-show', () => win.show()); win.on('enter-full-screen', save); win.on('leave-full-screen', save); win.on('closed', () => { win = null; });
  win.webContents.setWindowOpenHandler(() => ({action: 'deny'})); win.webContents.on('will-navigate', (e, u) => { if (!u.startsWith('game://')) e.preventDefault(); });
  win.webContents.on('before-input-event', (e, k) => { if (k.type !== 'keyDown') return; if (k.key === 'F11' || k.key === 'Enter' && k.alt) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } else if (k.key === 'F5' || (k.control || k.meta) && /^[rw]$/i.test(k.key)) e.preventDefault(); });
  win.loadURL('game://bluegills/index.html');
}
app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((w, p, ok, d) => ok(['fullscreen', 'screen-wake-lock', 'pointerLock', 'display-capture'].includes(p) || p === 'media' && !d?.mediaTypes?.length));
  // ('media' with no types is a picture of this window; a camera or microphone comes with a type and gets a no)
  // playing online shows the other guy this window and nothing else on the computer
  session.defaultSession.setDisplayMediaRequestHandler((q, ok) => ok(win && q.frame === win.webContents.mainFrame ? {video: win.webContents.mainFrame} : {}));
  protocol.handle('game', q => { const f = path.normalize(path.join(ROOT, decodeURIComponent(new URL(q.url).pathname))); return f.startsWith(ROOT + path.sep) ? net.fetch(pathToFileURL(f).toString()) : new Response('no', {status: 404}); });
  Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{label: 'Brews and Bluegills 2 Online', submenu: [{role: 'about'}, {type: 'separator'}, {role: 'hide'}, {role: 'togglefullscreen'}, {type: 'separator'}, {role: 'quit'}]}]) : null);
  try { powerSaveBlocker.start('prevent-display-sleep'); } catch (e) {} open(); app.on('activate', () => { if (!win) open(); });
});
app.on('second-instance', () => { if (win) { win.isMinimized() && win.restore(); win.focus(); } }); app.on('window-all-closed', () => app.quit());
ipcMain.on('quit', () => app.quit()); ipcMain.handle('full', () => { win.setFullScreen(!win.isFullScreen()); return !win.isFullScreen(); }); ipcMain.on('isfull', e => { e.returnValue = !!win?.isFullScreen(); });
