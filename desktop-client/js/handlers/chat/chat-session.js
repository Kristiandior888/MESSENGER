import { state as defaultState } from '../../app.js';

class ChatSessionService {
    constructor({
        state = defaultState,
        chatStore = state.chatStore,
        chatUIController = null,
        messageStreamController = null
    } = {}) {
        this.state = state;
        this.chatStore = chatStore;
        this.chatUIController = chatUIController;
        this.messageStreamController = messageStreamController;
        this.currentChatId = null;
    }

    setControllers({ chatUIController, messageStreamController }) {
        this.chatUIController = chatUIController;
        this.messageStreamController = messageStreamController;
    }

    async setCurrentChat(chatId) {
        console.log(`Установка текущего чата: ${chatId}`);
        this.chatStore.setCurrentChat(chatId);
        this.currentChatId = chatId;

        if (!this.chatUIController) {
            throw new Error('ChatUIController не настроен для ChatSessionService');
        }
        await this.chatUIController.updateChatAreaUI();
    }

    getCurrentChat() {
        return this.state.currentChat || this.currentChatId;
    }

    async cleanup() {
        if (!this.messageStreamController) {
            throw new Error('MessageStreamController не настроен для ChatSessionService');
        }
        await this.messageStreamController.stopAllMessageStreams();
        this.currentChatId = null;
        this.chatStore.setCurrentChat(null);
    }
}

const chatSessionService = new ChatSessionService();

export { ChatSessionService, chatSessionService };
