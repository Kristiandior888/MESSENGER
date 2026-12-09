// Этот файл отвечает ТОЛЬКО за связь с нейросетью
const { ipcMain } = require('electron');
const { CheckMessageUseCase } = require('../../application/usecases/CheckMessageUseCase.js');
const { RewriteMessageUseCase } = require('../../application/usecases/RewriteMessageUseCase.js');

// Экспортируем функцию регистрации
function registerRewriteHandlers(checkMessageUseCase, rewriteMessageUseCase) {
    ipcMain.handle('ai:check-message', async (event, text) => {
        try {
            return await checkMessageUseCase.execute(text);
        } catch (error) {
            console.error('Ошибка проверки:', error);
            return { isClean: true, violations: [] }; 
        }
    });

    ipcMain.handle('ai:rewrite-message', async (event, { text, reason }) => {
        return await rewriteMessageUseCase.execute(text, reason);
    });
}

module.exports = { registerRewriteHandlers };