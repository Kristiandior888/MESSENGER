import { state } from '../../app.js';
import { groupCreationController } from '../groups/index.js';
import { chatListService } from './chat-list.js';
import { userDirectoryService } from './chat-users.js';
import { chatUIController } from './chat-ui.js';
import { messageStreamController } from './chat-messages.js';
import { fileAttachmentController } from './chat-files.js';
import { messageSendController } from './chat-message-send.js';
import { chatSearchController } from './chat-search.js';
import { emojiPanelController } from './chat-emoji.js';

class ChatController {
    constructor({
        state: appState = state,
        chatStore = appState.chatStore,
        document = globalThis.document,
        storage = globalThis.localStorage,
        groupCreationController: groupCreation = groupCreationController,
        messageStreamController: messageStream = messageStreamController,
        chatListService: chats = chatListService,
        chatUIController: chatUI = chatUIController,
        fileAttachmentController: attachments = fileAttachmentController,
        messageSendController: messageSending = messageSendController,
        chatSearchController: searchController = chatSearchController,
        emojiPanelController: emojiController = emojiPanelController,
        setTimeout: schedule = globalThis.setTimeout.bind(globalThis)
    } = {}) {
        this.state = appState;
        this.chatStore = chatStore;
        this.document = document;
        this.storage = storage;
        this.groupCreationController = groupCreation;
        this.messageStreamController = messageStream;
        this.chatListService = chats;
        this.chatUIController = chatUI;
        this.fileAttachmentController = attachments;
        this.messageSendController = messageSending;
        this.chatSearchController = searchController;
        this.emojiPanelController = emojiController;
        this.setTimeout = schedule;
        this.isInitialized = false;
    }

    setupCreateGroupButton() {
        const createGroupBtn = this.document.getElementById('create-group-btn');
        if (!createGroupBtn) return;

        const newBtn = createGroupBtn.cloneNode(true);
        createGroupBtn.parentNode.replaceChild(newBtn, createGroupBtn);
        newBtn.addEventListener('click', event => {
            event.preventDefault();
            event.stopPropagation();
            this.groupCreationController.show();
        });
    }

    updateUserInfo() {
        const userEmail = this.document.getElementById('user-email');
        if (userEmail && this.state.currentUser) {
            const displayName =
                this.state.currentUser.name ||
                this.state.currentUser.email?.split('@')[0] ||
                'Пользователь';
            userEmail.textContent = displayName;
            console.log('Имя пользователя обновлено:', displayName);
        }

        const chatAvatar = this.document.getElementById('chat-avatar');
        if (chatAvatar && this.state.userAvatar) {
            chatAvatar.src = this.state.userAvatar;
        } else if (chatAvatar) {
            const savedAvatar = this.storage.getItem('userAvatar');
            if (savedAvatar) {
                this.chatStore.setUserAvatar(savedAvatar);
                chatAvatar.src = savedAvatar;
            }
        }
    }

    resetInitialization() {
        this.isInitialized = false;
        console.log('🔄 Флаг инициализации чата сброшен (нужна полная переинициализация)');
    }

    async setup() {
        if (this.isInitialized) {
            console.log('✅ Чат уже инициализирован, обновляем только UI');
            this.updateUserInfo();
            this.chatUIController.setupAvatar();
            await this.chatUIController.updateChatAreaUIOnly();
            return;
        }

        console.log('🚀 Полная инициализация чата...');
        this.updateUserInfo();

        await this.messageStreamController.stopGlobalMessageStream();
        await new Promise(resolve => this.setTimeout(resolve, 300));
        await this.chatListService.loadFromServer();

        this.updateUserInfo();
        this.chatUIController.setupAvatar();
        this.setupCreateGroupButton();
        this.fileAttachmentController.setup();
        this.messageSendController.setup();
        this.chatSearchController.setup();
        this.emojiPanelController.setup();

        await this.chatUIController.updateChatAreaUI();
        await new Promise(resolve => this.setTimeout(resolve, 200));

        if (this.state.chats && this.state.chats.length > 0) {
            console.log('🚀 Запуск стрима сообщений после инициализации чата');
            await this.messageStreamController.startGlobalMessageStream();
        } else {
            console.log('Нет чатов, стрим не запущен');
        }

        this.isInitialized = true;
        console.log('✅ Чат полностью инициализирован');
    }
}

const chatController = new ChatController();

export { ChatController, chatController };
