const { ipcMain: defaultIpcMain } = require('electron');
const { StopListAdapter } = require('./adapters/StopListAdapter.js');
const { LlmRewriterAdapter } = require('./adapters/LlmRewriterAdapter.js');
const { CheckMessageUseCase } = require('../application/usecases/CheckMessageUseCase.js');
const { RewriteMessageUseCase } = require('../application/usecases/RewriteMessageUseCase.js');
const { RewriteIpcController } = require('./ipc/rewriteHandler.js');

class MainIpcCompositionRoot {
    constructor({
        ipcMain = defaultIpcMain,
        stopListRepository = new StopListAdapter(),
        textRewriter = new LlmRewriterAdapter(),
        checkMessageUseCase = new CheckMessageUseCase(stopListRepository),
        rewriteMessageUseCase = new RewriteMessageUseCase(textRewriter)
    } = {}) {
        this.rewriteIpcController = new RewriteIpcController({
            ipcMain,
            checkMessageUseCase,
            rewriteMessageUseCase
        });
    }

    register() {
        this.rewriteIpcController.register();
    }

    dispose() {
        this.rewriteIpcController.dispose();
    }
}

module.exports = { MainIpcCompositionRoot };
