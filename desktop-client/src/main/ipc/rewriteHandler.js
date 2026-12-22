class RewriteIpcController {
    constructor({ ipcMain, checkMessageUseCase, rewriteMessageUseCase }) {
        this.ipcMain = ipcMain;
        this.checkMessageUseCase = checkMessageUseCase;
        this.rewriteMessageUseCase = rewriteMessageUseCase;
        this.isRegistered = false;
    }

    register() {
        if (this.isRegistered) return;

        this.ipcMain.handle('ai:check-message', (_event, text) => {
            return this.checkMessageUseCase.execute(text);
        });

        this.ipcMain.handle('ai:rewrite-message', (_event, { text, reason }) => {
            return this.rewriteMessageUseCase.execute(text, reason);
        });

        this.isRegistered = true;
    }

    dispose() {
        if (!this.isRegistered) return;

        this.ipcMain.removeHandler('ai:check-message');
        this.ipcMain.removeHandler('ai:rewrite-message');
        this.isRegistered = false;
    }
}

module.exports = { RewriteIpcController };
