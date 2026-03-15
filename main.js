const { app, BrowserWindow } = require('electron');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 1000,
    height: 800,
    title: '블로그 서식 복사기',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  win.loadFile('index.html');
  win.webContents.openDevTools({ mode: 'bottom' });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  app.quit();
});
