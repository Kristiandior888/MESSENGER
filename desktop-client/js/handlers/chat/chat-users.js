import { state } from '../../app.js';
import { grpcServiceProvider } from './grpc-init.js';

class UserDirectoryService {
    constructor({
        state: appState = state,
        chatStore = appState.chatStore,
        grpcServiceProvider: grpcProvider = grpcServiceProvider,
        chatListController = null,
        chatUIController = null
    } = {}) {
        this.state = appState;
        this.chatStore = chatStore;
        this.grpcServiceProvider = grpcProvider;
        this.chatListController = chatListController;
        this.chatUIController = chatUIController;
        this.userNames = new Map();
        this.userEmails = new Map();
    }

    setControllers({ chatListController, chatUIController }) {
        this.chatListController = chatListController;
        this.chatUIController = chatUIController;
    }

    async loadAllFromServer() {
        try {
            const { service } = await this.grpcServiceProvider.getService();

            if (typeof service.getUsers !== 'function') {
                console.warn('Метод getUsers не реализован на сервере');
                return [];
            }

            const response = await service.getUsers('');
            if (response.error) {
                console.error('Ошибка загрузки пользователей:', response.error);
                return [];
            }

            const users = response.users || [];
            this.userNames.clear();
            this.userEmails.clear();

            users.forEach(user => {
                const userName = user.name || user.email?.split('@')[0] ||
                    (user.id === this.state.currentUser?.id ? 'Вы' : 'Пользователь');
                this.userNames.set(user.id, userName);
                this.userEmails.set(user.id, user.email);
            });

            if (this.state.currentUser && !this.userNames.has(this.state.currentUser.id)) {
                this.userNames.set(this.state.currentUser.id, 'Вы');
                this.userEmails.set(this.state.currentUser.id, this.state.currentUser.email);
            }

            console.log(`📋 Загружено ${users.length} пользователей в кэш`);
            return users;
        } catch (error) {
            console.error('❌ Ошибка загрузки пользователей:', error);
            return [];
        }
    }

    async fetchAndCacheUserData(userId) {
        if (!userId) return null;

        if (this.userNames.has(userId) && this.userEmails.has(userId)) {
            return {
                name: this.userNames.get(userId),
                email: this.userEmails.get(userId)
            };
        }

        try {
            const { service } = await this.grpcServiceProvider.getService();
            const response = await service.getUser(userId);

            if (response && response.user) {
                const name = response.user.name || response.user.email?.split('@')[0] || null;
                this.userNames.set(userId, name);
                this.userEmails.set(userId, response.user.email);
                return {
                    name,
                    email: response.user.email
                };
            }
        } catch (error) {
            console.error(`❌ Ошибка загрузки пользователя ${userId}:`, error);
        }

        return null;
    }

    getAllUsersFromCache() {
        const users = [];
        for (const [id, name] of this.userNames) {
            if (id === this.state.currentUser?.id) continue;
            users.push({
                id,
                name,
                email: this.userEmails.get(id)
            });
        }
        return users;
    }

    getCachedUserName(userId) {
        return this.userNames.get(userId) || null;
    }

    getCachedUserEmail(userId) {
        return this.userEmails.get(userId) || null;
    }

    async refreshAllChatNames() {
        await this.loadAllFromServer();

        for (const chat of this.state.chats) {
            if (chat.type === 'GROUP' || chat.type === 1) continue;

            if (chat.other_user_id && this.userNames.has(chat.other_user_id)) {
                this.chatStore.updateChat(chat.id, {
                    other_user_name: this.userNames.get(chat.other_user_id),
                    other_user_email: this.userEmails.get(chat.other_user_id)
                });
            }
        }

        if (!this.chatListController) {
            throw new Error('ChatListController не настроен для UserDirectoryService');
        }
        await this.chatListController.updateChatsList();
        if (this.state.currentChat) {
            if (!this.chatUIController) {
                throw new Error('ChatUIController не настроен для UserDirectoryService');
            }
            await this.chatUIController.updateChatAreaUI();
        }
    }
}

const userDirectoryService = new UserDirectoryService();

export { UserDirectoryService, userDirectoryService };
