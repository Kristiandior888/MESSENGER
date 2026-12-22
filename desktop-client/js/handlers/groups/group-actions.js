import { state } from '../../app.js';
import { notificationService } from '../../utils/notificationUtils.js';

class GroupActionsController {
    constructor({
        state: appState = state,
        document = globalThis.document,
        loadMessagesFromServer: loadMessages = async (...args) => {
            const { messageStreamController } = await import('../chat/chat-messages.js');
            return messageStreamController.loadMessagesFromServer(...args);
        },
        updateChatsList: refreshChats = async (...args) => {
            const { chatListController } = await import('./index.js');
            return chatListController.updateChatsList(...args);
        },
        notificationService: notifications = notificationService
    } = {}) {
        this.state = appState;
        this.document = document;
        this.loadMessagesFromServer = loadMessages;
        this.updateChatsList = refreshChats;
        this.notificationService = notifications;
    }

    async leaveGroup(groupId) {
        try {
            // The server has no group-leave endpoint yet, so this is local-only.
            const group = this.state.chats.find(chat => chat.id === groupId);
            const groupName = group?.name || 'Группа';

            const index = this.state.chats.findIndex(chat => chat.id === groupId);
            if (index !== -1) {
                this.state.chats.splice(index, 1);
            }

            await this.updateChatsList();

            if (this.state.currentChat === groupId) {
                this.state.currentChat = this.state.chats[0]?.id || null;
                if (this.state.currentChat) {
                    await this.loadMessagesFromServer(this.state.currentChat);
                } else {
                    const { chatUIController } = await import('../chat/chat-ui.js');
                    await chatUIController.updateChatAreaUI();
                }
            }

            this.notificationService.showNotification(`Вы вышли из группы "${groupName}"`);
        } catch (error) {
            console.error('Ошибка выхода из группы:', error);
            this.notificationService.showErrorToast('Не удалось выйти из группы');
        }
    }

    clearChatHistory(chatId) {
        const messagesDiv = this.document.getElementById('messages');
        if (messagesDiv && this.state.currentChat === chatId) {
            messagesDiv.innerHTML = '<div class="no-messages">Нет сообщений. Напишите первое сообщение!</div>';
        }

        console.log(`Очистка истории чата ${chatId}`);
        this.notificationService.showNotification('История очищена');
    }

}

const groupActionsController = new GroupActionsController();

export { GroupActionsController, groupActionsController };
