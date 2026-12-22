const { app, BrowserWindow, Menu, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs').promises;
const { MainIpcCompositionRoot } = require('./src/main/ipcHandlers.js');

const SCREEN_PAGES = new Map([
    ['pages/login-request.html', path.join(__dirname, 'pages', 'login-request.html')],
    ['pages/login-verify.html', path.join(__dirname, 'pages', 'login-verify.html')],
    ['pages/chat.html', path.join(__dirname, 'pages', 'chat.html')],
    ['pages/profile.html', path.join(__dirname, 'pages', 'profile.html')],
    ['pages/settings.html', path.join(__dirname, 'pages', 'settings.html')],
    ['pages/group-info.html', path.join(__dirname, 'pages', 'group-info.html')]
]);

ipcMain.handle('screens:load', async (_event, page) => {
    const filePath = SCREEN_PAGES.get(page);
    if (!filePath) {
        throw new Error(`Неизвестная страница приложения: ${page}`);
    }

    return fs.readFile(filePath, 'utf8');
});

process.on('uncaughtException', (error) => {
    const msg = String(error?.message || '');
    if (msg.includes('CANCELLED') || msg.includes('Cancelled on client')) {
        return;
    }
    console.error('Критическая ошибка:', error);
});

if (process.env.PORTABLE_EXECUTABLE_DIR) {
    const userDataPath = path.join(process.env.PORTABLE_EXECUTABLE_DIR, 'user-data');
    app.setPath('userData', userDataPath);
}

function createWindow() {
    const win = new BrowserWindow({
        width: 1200,
        height: 800,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false,
            // preload удален, так как он больше не нужен
        }
    });

    win.loadFile('index.html');
    win.webContents.openDevTools();
}

Menu.setApplicationMenu(null);

app.whenReady().then(() => {
    new MainIpcCompositionRoot({ ipcMain }).register();
    createWindow();
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});
