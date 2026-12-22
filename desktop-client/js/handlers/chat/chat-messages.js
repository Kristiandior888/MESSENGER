import { state } from '../../app.js';
import { grpcServiceProvider, messageStreamManager as defaultMessageStreamManager } from './grpc-init.js';
import { chatSessionService as defaultChatSessionService } from './chat-session.js';
import { isGroupChat } from '../../utils/chatUtils.js';
import { notificationService } from '../../utils/notificationUtils.js';
import { formatMessageTime, formatDateSeparator, getDateKey } from '../../utils/dateUtils.js';

class MessageStreamController {
    constructor({
        state: appState = state,
        chatStore = appState.chatStore,
        document = globalThis.document,
        grpcServiceProvider: grpcProvider = grpcServiceProvider,
        messageStreamManager: streamManager = defaultMessageStreamManager,
        chatSessionService = defaultChatSessionService,
        chatListController = null,
        isGroupChat: isGroup = (...args) => isGroupChat(...args),
        notificationService: notifications = notificationService,
        formatMessageTime: formatTime = formatMessageTime,
        formatDateSeparator: formatDate = formatDateSeparator,
        getDateKey: dateKey = getDateKey,
    } = {}) {
        this.state = appState;
        this.chatStore = chatStore;
        this.document = document;
        this.grpcServiceProvider = grpcProvider;
        this.messageStreamManager = streamManager;
        this.chatSessionService = chatSessionService;
        this.chatListController = chatListController;
        this.isGroupChat = isGroup;
        this.notificationService = notifications;
        this.formatMessageTime = formatTime;
        this.formatDateSeparator = formatDate;
        this.getDateKey = dateKey;
        this.lastRenderedDateKey = null;
        this.isLoadingMessages = false;
        this.lastProcessedMessageIds = new Set();
    }

    createMessageElement(message, chat) {
        const isSent = message.sender_id === this.state.currentUser?.id;
        const type = isSent ? 'sent' : 'received';
        const timeText = this.formatMessageTime(message.timestamp);

        const messageDiv = this.document.createElement('div');
        messageDiv.className = `message ${type}`;
        messageDiv.dataset.messageId = message.id;

        const isGroup = this.isGroupChat(chat);
        if (isGroup && !isSent) {
            let senderName = 'Пользователь';

            if (chat.participants && Array.isArray(chat.participants)) {
                const sender = chat.participants.find(participant => participant.id === message.sender_id);
                if (sender) {
                    senderName = sender.name || sender.email?.split('@')[0] || 'Пользователь';
                }
            }

            if (message.sender_name) {
                senderName = message.sender_name;
            }

            const senderDiv = this.document.createElement('div');
            senderDiv.className = 'message-sender';
            senderDiv.textContent = senderName;
            messageDiv.appendChild(senderDiv);
        }

        if (message.text) {
            const textDiv = this.document.createElement('div');
            textDiv.className = 'text';
            textDiv.textContent = message.text;
            messageDiv.appendChild(textDiv);
        }

        const metaDiv = this.document.createElement('div');
        metaDiv.className = 'message-meta';

        if (timeText) {
            const timeSpan = this.document.createElement('span');
            timeSpan.className = 'time';
            timeSpan.textContent = timeText;
            metaDiv.appendChild(timeSpan);
        }

        if (type === 'sent') {
            const statusSpan = this.document.createElement('span');
            const status = message.status?.toLowerCase() || 'sent';
            statusSpan.className = `message-status ${status}`;
            metaDiv.appendChild(statusSpan);
        }

        messageDiv.appendChild(metaDiv);
        return messageDiv;
    }

    createDateSeparatorElement(timestamp) {
        const separatorDiv = this.document.createElement('div');
        separatorDiv.className = 'date-separator';

        const label = this.document.createElement('span');
        label.className = 'date-separator-label';
        label.textContent = this.formatDateSeparator(timestamp);

        separatorDiv.appendChild(label);
        return separatorDiv;
    }

    appendNewMessage(chatId, message, chat) {
        const messagesDiv = this.document.getElementById('messages');
        if (!messagesDiv || this.chatSessionService.getCurrentChat() !== chatId) return false;

        if (this.lastProcessedMessageIds.has(message.id)) return false;
        if (this.document.querySelector(`.message[data-message-id="${message.id}"]`)) return false;

        this.lastProcessedMessageIds.add(message.id);
        if (this.lastProcessedMessageIds.size > 100) {
            const oldestId = this.lastProcessedMessageIds.values().next().value;
            this.lastProcessedMessageIds.delete(oldestId);
        }

        const noMessagesDiv = messagesDiv.querySelector('.no-messages');
        if (noMessagesDiv) {
            noMessagesDiv.remove();
        }

        const dateKey = this.getDateKey(message.timestamp);
        if (dateKey && dateKey !== this.lastRenderedDateKey) {
            messagesDiv.appendChild(this.createDateSeparatorElement(message.timestamp));
            this.lastRenderedDateKey = dateKey;
        }

        messagesDiv.appendChild(this.createMessageElement(message, chat));
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
        return true;
    }

    async loadMessagesFromServer(chatId) {
        if (!chatId) return;

        this.isLoadingMessages = true;
        try {
            const { service } = await this.grpcServiceProvider.getService();
            const response = await service.getMessages(chatId, 50);

            const messagesDiv = this.document.getElementById('messages');
            if (!messagesDiv) return;

            messagesDiv.innerHTML = '';
            this.lastProcessedMessageIds.clear();
            this.lastRenderedDateKey = null;

            if (!response.messages || response.messages.length === 0) {
                messagesDiv.innerHTML = '<div class="no-messages">Нет сообщений. Напишите первое сообщение!</div>';
                return;
            }

            const chat = this.state.chats?.find(item => item.id === chatId);
            const sortedMessages = [...response.messages].sort((first, second) => {
                const firstTime = Number(first.timestamp) || 0;
                const secondTime = Number(second.timestamp) || 0;
                return firstTime - secondTime;
            });

            sortedMessages.forEach(message => {
                this.lastProcessedMessageIds.add(message.id);
            });

            sortedMessages.forEach(message => {
                const dateKey = this.getDateKey(message.timestamp);
                if (dateKey && dateKey !== this.lastRenderedDateKey) {
                    messagesDiv.appendChild(this.createDateSeparatorElement(message.timestamp));
                    this.lastRenderedDateKey = dateKey;
                }

                messagesDiv.appendChild(this.createMessageElement(message, chat));
            });

            messagesDiv.scrollTop = messagesDiv.scrollHeight;
        } catch (error) {
            console.error('❌ Ошибка загрузки сообщений:', error);
            this.notificationService.showErrorToast('Не удалось загрузить сообщения');
        } finally {
            this.isLoadingMessages = false;
        }
    }

    async startGlobalMessageStream() {
        return this.messageStreamManager.start(message => this.handleIncomingMessage(message));
    }

    handleIncomingMessage(message) {
        const chat = this.state.chats?.find(item => item.id === message.chatid);
        if (!chat) return;

        if (this.state.currentChat === message.chatid) {
            this.appendNewMessage(message.chatid, message, chat);
        }

        this.updateChatLastMessage(message.chatid, message);
    }

    async stopGlobalMessageStream() {
        return this.messageStreamManager.stop();
    }

    setChatListController(chatListController) {
        this.chatListController = chatListController;
    }

    updateChatLastMessage(chatId, message) {
        const chat = this.chatStore.updateChat(chatId, { last_message: message });
        if (chat) {
            if (!this.chatListController) {
                throw new Error('ChatListController не настроен для MessageStreamController');
            }
            this.chatListController.updateChatsList();
        }
    }

    async stopAllMessageStreams() {
        await this.messageStreamManager.stop();
        this.lastProcessedMessageIds.clear();
        this.isLoadingMessages = false;
        this.lastRenderedDateKey = null;
    }

    resetMessagesState() {
        this.isLoadingMessages = false;
        this.lastRenderedDateKey = null;
        this.lastProcessedMessageIds.clear();
    }
}

const messageStreamController = new MessageStreamController();

export { MessageStreamController, messageStreamController };
