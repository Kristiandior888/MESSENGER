import { state } from '../../app.js';
import { screenManager as defaultScreenManager } from '../../ui.js';
import { getChatDisplayName, isGroupChat } from '../../utils/chatUtils.js';
import { chatSessionService as defaultChatSessionService } from './chat-session.js';
import { chatContextMenuController } from '../groups/group-context-menu.js';
import { escapeHtml } from '../../utils/domUtils.js';
import { notificationService } from '../../utils/notificationUtils.js';

class ChatUIController {
    constructor({
        state: appState = state,
        chatStore = appState.chatStore,
        document = globalThis.document,
        storage = globalThis.localStorage,
        screenManager = defaultScreenManager,
        chatSessionService = defaultChatSessionService,
        messageStreamController = null,
        getChatDisplayName: getDisplayName = (...args) => getChatDisplayName(...args),
        isGroupChat: isGroup = (...args) => isGroupChat(...args),
        chatContextMenuController: contextMenu = chatContextMenuController,
        escapeHtml: escape = escapeHtml,
        notificationService: notifications = notificationService
    } = {}) {
        this.state = appState;
        this.chatStore = chatStore;
        this.document = document;
        this.storage = storage;
        this.screenManager = screenManager;
        this.chatSessionService = chatSessionService;
        this.messageStreamController = messageStreamController;
        this.getChatDisplayName = getDisplayName;
        this.isGroupChat = isGroup;
        this.chatContextMenuController = contextMenu;
        this.escapeHtml = escape;
        this.notificationService = notifications;
    }

    async updateChatAreaUI(loadMessages = true) {
        console.log(
            `Полное обновление UI чата, currentChat: ${this.state.currentChat}, loadMessages: ${loadMessages}`
        );

        const messagesDiv = this.document.getElementById('messages');
        const messageInput = this.document.querySelector('.message-input');
        const chatArea = this.document.querySelector('.chat-area');
        const chatName = this.document.getElementById('chat-name');
        const chatStatus = this.document.getElementById('chat-status');
        const chatHeaderAvatar = this.document.querySelector('.chat-avatar-placeholder span');

        if (!messagesDiv || !messageInput || !chatArea) return;

        const oldPlaceholder = this.document.getElementById('chat-placeholder');
        if (oldPlaceholder) oldPlaceholder.remove();

        if (this.chatSessionService.getCurrentChat()) {
            messagesDiv.style.display = 'flex';
            messageInput.style.display = 'flex';

            const currentChat = this.state.chats?.find(chat => chat.id === this.state.currentChat);
            if (currentChat) {
                const displayName = this.getChatDisplayName(currentChat);
                if (chatName) chatName.textContent = displayName;
                if (chatHeaderAvatar) {
                    chatHeaderAvatar.textContent = this.isGroupChat(currentChat) ? '👥' : '💬';
                }
                if (chatStatus) {
                    if (this.isGroupChat(currentChat)) {
                        const participantsCount = currentChat.participants?.length || 0;
                        chatStatus.textContent = `${participantsCount} участников`;
                    } else {
                        chatStatus.textContent = '';
                    }
                }
            }

            if (loadMessages) {
                await this.getMessageStreamController().loadMessagesFromServer(
                    this.chatSessionService.getCurrentChat()
                );
            }
        } else {
            messagesDiv.style.display = 'none';
            messageInput.style.display = 'none';

            if (chatName) chatName.textContent = 'Выберите чат';
            if (chatStatus) chatStatus.textContent = '';
            if (chatHeaderAvatar) chatHeaderAvatar.textContent = '💬';

            const placeholder = this.document.createElement('div');
            placeholder.id = 'chat-placeholder';
            placeholder.className = 'chat-placeholder';
            placeholder.innerHTML = `
                <div class="placeholder-content">
                    <div class="placeholder-icon">💬</div>
                    <h3>Выберите чат для общения</h3>
                    <p>Нажмите на чат в списке слева, чтобы начать переписку</p>
                </div>
            `;

            chatArea.insertBefore(placeholder, messagesDiv);
        }
    }

    async updateChatAreaUIOnly() {
        return this.updateChatAreaUI(false);
    }

    setMessageStreamController(messageStreamController) {
        this.messageStreamController = messageStreamController;
    }

    getMessageStreamController() {
        if (!this.messageStreamController) {
            throw new Error('MessageStreamController не настроен для ChatUIController');
        }
        return this.messageStreamController;
    }

    createChatItemElement(chat) {
        const chatItem = this.document.createElement('div');
        chatItem.className = 'chat-item';
        chatItem.dataset.chatId = chat.id;

        const displayName = this.getChatDisplayName(chat);
        const isGroup = this.isGroupChat(chat);
        const typeIcon = isGroup ? '👥 ' : '💬 ';
        const pinIcon = chat.pinned ? '📌 ' : '';
        const unreadBadge = chat.unread_count > 0
            ? `<span class="unread-badge">${chat.unread_count}</span>`
            : '';

        chatItem.innerHTML = `
            <div class="chat-item-row">
                <div class="chat-item-name">
                    <span>${typeIcon}</span>
                    <span class="chat-name-span">${pinIcon}${this.escapeHtml(displayName)}</span>
                </div>
                ${unreadBadge}
            </div>
        `;

        chatItem.addEventListener('click', async () => {
            this.document.querySelectorAll('.chat-item').forEach(item => item.classList.remove('active'));
            chatItem.classList.add('active');
            await this.chatSessionService.setCurrentChat(chat.id);
        });

        chatItem.addEventListener('contextmenu', event => {
            event.preventDefault();
            event.stopPropagation();
            this.chatContextMenuController.show(event, chat);
        });

        return chatItem;
    }

    setupAvatar() {
        const chatAvatar = this.document.getElementById('chat-avatar');
        if (chatAvatar) {
            if (this.state.userAvatar) {
                chatAvatar.src = this.state.userAvatar;
            } else {
                const savedAvatar = this.storage.getItem('userAvatar');
                if (savedAvatar) {
                    this.chatStore.setUserAvatar(savedAvatar);
                    chatAvatar.src = savedAvatar;
                }
            }
        }

        const avatarWrapper = this.document.getElementById('avatar-wrapper');
        if (avatarWrapper) {
            const wrapper = this.replaceWithClone(avatarWrapper);
            wrapper.addEventListener('click', () => this.screenManager.show('profile'));
        }
    }

    showErrorMessage(message) {
        this.notificationService.showErrorToast(message);
    }

    replaceWithClone(element) {
        const clone = element.cloneNode(true);
        element.parentNode.replaceChild(clone, element);
        return clone;
    }
}

const chatUIController = new ChatUIController();

export { ChatUIController, chatUIController };
