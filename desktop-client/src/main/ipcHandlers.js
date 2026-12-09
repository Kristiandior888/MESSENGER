// Этот файл — Composition Root (место, где мы собираем приложение)
const { StopListAdapter } = require('./adapters/StopListAdapter.js');
const { LlmRewriterAdapter } = require('./adapters/LlmRewriterAdapter.js');
const { CheckMessageUseCase } = require('../application/usecases/CheckMessageUseCase.js');
const { RewriteMessageUseCase } = require('../application/usecases/RewriteMessageUseCase.js');
const { registerRewriteHandlers } = require('./ipc/rewriteHandler.js');

// 1. Создаем адаптеры (инфраструктура)
const stopListRepo = new StopListAdapter();
const textRewriter = new LlmRewriterAdapter();

// 2. Создаем Use Cases (бизнес-логика)
const checkMessageUseCase = new CheckMessageUseCase(stopListRepo);
const rewriteMessageUseCase = new RewriteMessageUseCase(textRewriter);

// 3. Регистрируем обработчики (связываем Electron с Use Cases)
function registerIpcHandlers() {
    registerRewriteHandlers(checkMessageUseCase, rewriteMessageUseCase);
}

module.exports = { registerIpcHandlers };

//написать диай по хорошему, что бы норм было.