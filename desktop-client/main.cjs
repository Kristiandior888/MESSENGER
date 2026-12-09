const { app, BrowserWindow, Menu } = require('electron');
const path = require('path');
const { registerIpcHandlers } = require('./src/main/ipcHandlers.js');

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
    registerIpcHandlers(); // Регистрируем IPC-обработчики для нейросети
    createWindow();
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});