import { state as defaultState } from '../../app.js';

class ChatSessionService {
    constructor({ state = defaultState } = {}) {
        this.state = state;
        this.currentChatId = null;
    }

    async setCurrentChat(chatId) {
        console.log(`Установка текущего чата: ${chatId}`);
        this.state.currentChat = chatId;
        this.currentChatId = chatId;

        const { chatUIController } = await import('./chat-ui.js');
        await chatUIController.updateChatAreaUI();
    }

    getCurrentChat() {
        return this.state.currentChat || this.currentChatId;
    }

    async cleanup() {
        const { messageStreamController } = await import('./chat-messages.js');
        await messageStreamController.stopAllMessageStreams();
        this.currentChatId = null;
        this.state.currentChat = null;
    }
}

const chatSessionService = new ChatSessionService();

export { ChatSessionService, chatSessionService };
