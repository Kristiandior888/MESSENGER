import { state } from '../../app.js';
import { grpcServiceProvider } from './grpc-init.js';
import { notificationService } from '../../utils/notificationUtils.js';
import { userDirectoryService } from './chat-users.js';

class ChatListService {
    constructor({
        state: appState = state,
        chatStore = appState.chatStore,
        grpcServiceProvider: grpcProvider = grpcServiceProvider,
        notificationService: notifications = notificationService,
        chatListController = null,
        loadAllUsersFromServer: loadUsers = (...args) =>
            userDirectoryService.loadAllFromServer(...args),
        getAllUsersFromCache: getCachedUsers = (...args) =>
            userDirectoryService.getAllUsersFromCache(...args),
    } = {}) {
        this.state = appState;
        this.chatStore = chatStore;
        this.grpcServiceProvider = grpcProvider;
        this.notificationService = notifications;
        this.chatListController = chatListController;
        this.loadAllUsersFromServer = loadUsers;
        this.getAllUsersFromCache = getCachedUsers;
    }

    setChatListController(chatListController) {
        this.chatListController = chatListController;
    }

    updateChatsList() {
        if (!this.chatListController) {
            throw new Error('ChatListController не настроен для ChatListService');
        }
        return this.chatListController.updateChatsList();
    }

    async loadFromServer() {
        const { service } = await this.grpcServiceProvider.getService();
        console.log('👤 Текущий пользователь:', this.state.currentUser);

        try {
            await this.loadAllUsersFromServer();

            const response = await service.getChats();
            console.log('📦 Получены чаты от сервера:', response.chats);

            const processedChats = [];

            for (const chat of (response.chats || [])) {
                const isGroup = chat.type === 'GROUP' || chat.type === 1;

                if (!isGroup) {
                    let otherUserId = null;
                    let otherUserName = null;
                    let otherUserEmail = null;

                    if (chat.participants && Array.isArray(chat.participants)) {
                        const otherParticipant = chat.participants.find(
                            participant => participant.id !== this.state.currentUser?.id
                        );
                        if (otherParticipant) {
                            otherUserId = otherParticipant.id;
                            otherUserName = otherParticipant.name || otherParticipant.email?.split('@')[0];
                            otherUserEmail = otherParticipant.email;
                        }
                    }

                    if (!otherUserId && chat.last_message?.sender_id) {
                        const senderId = chat.last_message.sender_id;
                        if (senderId !== this.state.currentUser?.id) {
                            otherUserId = senderId;
                            const cachedUser = this.getAllUsersFromCache().find(user => user.id === senderId);
                            if (cachedUser?.name) otherUserName = cachedUser.name;
                            if (cachedUser?.email) otherUserEmail = cachedUser.email;
                        }
                    }

                    if (!otherUserId && chat.id && this.state.currentUser) {
                        const parts = chat.id.split('_');
                        for (const part of parts) {
                            if (part !== this.state.currentUser.id && part.length > 5) {
                                const cachedUser = this.getAllUsersFromCache().find(user => user.id === part);
                                if (cachedUser) {
                                    otherUserId = part;
                                    otherUserName = cachedUser.name;
                                    otherUserEmail = cachedUser.email;
                                    break;
                                }
                            }
                        }
                    }

                    if (otherUserId) chat.other_user_id = otherUserId;
                    if (otherUserName) chat.other_user_name = otherUserName;
                    if (otherUserEmail) chat.other_user_email = otherUserEmail;

                    console.log(
                        `📝 Чат ${chat.id}: собеседник ID=${otherUserId}, имя=${otherUserName}, email=${otherUserEmail}`
                    );
                }

                processedChats.push(chat);
            }

            this.chatStore.setChats(processedChats);
            await this.updateChatsList();
            return this.chatStore.chats;
        } catch (error) {
            console.error('Ошибка загрузки чатов:', error);
            this.notificationService.showErrorToast('Не удалось загрузить список чатов');

            await this.loadAllUsersFromServer();
            await this.updateChatsList();
            return [];
        }
    }

    async createWithUser(userId, userName, userEmail) {
        try {
            const { service } = await this.grpcServiceProvider.getService();
            console.log('🔨 Создание чата с пользователем:', { userId, userName, userEmail });

            const existingChat = this.state.chats.find(chat => {
                if (chat.type === 'GROUP' || chat.type === 1) return false;
                if (chat.other_user_id === userId) return true;
                if (chat.participants) {
                    return chat.participants.some(participant => participant.id === userId);
                }
                return false;
            });

            if (existingChat) {
                console.log('✅ Чат уже существует:', existingChat);
                return existingChat;
            }

            const response = await service.createChat('PRIVATE', '', [userId]);
            console.log('📨 Ответ сервера:', response);

            if (response && response.chat) {
                const newChat = response.chat;
                newChat.other_user_id = userId;
                newChat.other_user_name = userName;
                newChat.other_user_email = userEmail;

                this.chatStore.addChat(newChat);
                await this.updateChatsList();
                return newChat;
            }

            throw new Error(response?.error || 'Не удалось создать чат');
        } catch (error) {
            console.error('❌ Ошибка создания чата:', error);
            throw error;
        }
    }
}

const chatListService = new ChatListService();

export { ChatListService, chatListService };
