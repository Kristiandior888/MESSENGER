import { state } from '../../app.js';
import { notificationService } from '../../utils/notificationUtils.js';

class GroupActionsController {
    constructor({
        state: appState = state,
        chatStore = appState.chatStore,
        document = globalThis.document,
        messageStreamController = null,
        chatListController = null,
        chatUIController = null,
        notificationService: notifications = notificationService
    } = {}) {
        this.state = appState;
        this.chatStore = chatStore;
        this.document = document;
        this.messageStreamController = messageStreamController;
        this.chatListController = chatListController;
        this.chatUIController = chatUIController;
        this.notificationService = notifications;
    }

    setDependencies({ messageStreamController, chatListController, chatUIController }) {
        this.messageStreamController = messageStreamController;
        this.chatListController = chatListController;
        this.chatUIController = chatUIController;
    }

    async leaveGroup(groupId) {
        try {
            // The server has no group-leave endpoint yet, so this is local-only.
            const group = this.state.chats.find(chat => chat.id === groupId);
            const groupName = group?.name || 'Группа';

            this.chatStore.removeChat(groupId);

            if (!this.chatListController) {
                throw new Error('ChatListController не настроен для GroupActionsController');
            }
            await this.chatListController.updateChatsList();

            if (this.state.currentChat === groupId) {
                this.chatStore.setCurrentChat(this.state.chats[0]?.id || null);
                if (this.state.currentChat) {
                    if (!this.messageStreamController) {
                        throw new Error('MessageStreamController не настроен для GroupActionsController');
                    }
                    await this.messageStreamController.loadMessagesFromServer(this.state.currentChat);
                } else {
                    if (!this.chatUIController) {
                        throw new Error('ChatUIController не настроен для GroupActionsController');
                    }
                    await this.chatUIController.updateChatAreaUI();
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
