import { state } from '../../app.js';
import { chatListService } from './chat-list.js';
import { escapeHtml } from '../../utils/domUtils.js';
import { notificationService } from '../../utils/notificationUtils.js';

class UserListController {
    constructor({
        state: appState = state,
        chatStore = appState.chatStore,
        document = globalThis.document,
        chatListService: chats = chatListService,
        messageStreamController = null,
        escapeHtml: escape = escapeHtml,
        notificationService: notifications = notificationService,
        setTimeout: schedule = globalThis.setTimeout.bind(globalThis)
    } = {}) {
        this.state = appState;
        this.chatStore = chatStore;
        this.document = document;
        this.chatListService = chats;
        this.messageStreamController = messageStreamController;
        this.escapeHtml = escape;
        this.notificationService = notifications;
        this.setTimeout = schedule;
    }

    setMessageStreamController(messageStreamController) {
        this.messageStreamController = messageStreamController;
    }

    createUserListItem(user) {
        const userItem = this.document.createElement('div');
        userItem.className = 'chat-item';
        userItem.dataset.userId = user.id;
        userItem.dataset.isVirtual = 'true';

        const displayName = user.name || user.email?.split('@')[0] || 'Пользователь';
        const displayEmail = user.email || '';

        userItem.innerHTML = `
            <div class="user-list-row">
                <div class="user-list-avatar">👤</div>
                <div class="user-list-info">
                    <div class="user-list-name">${this.escapeHtml(displayName)}</div>
                    <div class="user-list-email">${this.escapeHtml(displayEmail)}</div>
                </div>
                <span class="chat-type-icon">💬</span>
            </div>
        `;

        userItem.addEventListener('click', async () => {
            await this.openChatWithUser(user);
        });

        userItem.addEventListener('contextmenu', event => {
            event.preventDefault();
            event.stopPropagation();
            this.showUserContextMenu(event, user);
        });

        return userItem;
    }

    async openChatWithUser(user) {
        const chat = await this.getOrCreateChatWithUser(user);
        if (!chat) return null;

        this.chatStore.setCurrentChat(chat.id);
        this.document.querySelectorAll('.chat-item').forEach(item => item.classList.remove('active'));

        const targetItem = this.document.querySelector(
            `.chat-item[data-chat-id="${chat.id}"], .chat-item[data-user-id="${user.id}"]`
        );
        if (targetItem) targetItem.classList.add('active');

        if (!this.messageStreamController) {
            throw new Error('MessageStreamController не настроен для UserListController');
        }
        await this.messageStreamController.loadMessagesFromServer(chat.id);
        return chat;
    }

    async getOrCreateChatWithUser(user) {
        const existingChat = this.state.chats.find(chat => {
            if (chat.type === 'GROUP' || chat.type === 1) return false;
            if (chat.other_user_id === user.id) return true;
            if (chat.participants && Array.isArray(chat.participants)) {
                return chat.participants.some(participant => participant.id === user.id);
            }
            return false;
        });

        if (existingChat) {
            console.log('✅ Чат уже существует:', existingChat.id);
            return existingChat;
        }

        try {
            return await this.chatListService.createWithUser(user.id, user.name, user.email);
        } catch (error) {
            console.error('❌ Ошибка создания чата:', error);
            this.notificationService.showErrorToast('Не удалось создать чат с пользователем');
            return null;
        }
    }

    showUserContextMenu(event, user) {
        const existingMenu = this.document.querySelector('.chat-context-menu');
        if (existingMenu) existingMenu.remove();

        const menu = this.document.createElement('div');
        menu.className = 'chat-context-menu';
        menu.style.position = 'fixed';
        menu.style.top = event.clientY + 'px';
        menu.style.left = event.clientX + 'px';

        menu.innerHTML = `
            <div class="context-menu-item" data-action="start-chat">
                <span>💬 Начать чат</span>
            </div>
            <div class="context-menu-item" data-action="view-profile">
                <span>👤 Просмотр профиля</span>
            </div>
        `;

        this.document.body.appendChild(menu);

        const startChatItem = menu.querySelector('[data-action="start-chat"]');
        startChatItem.addEventListener('click', async () => {
            menu.remove();
            await this.openChatWithUser(user);
        });

        const profileItem = menu.querySelector('[data-action="view-profile"]');
        if (profileItem) {
            profileItem.addEventListener('click', () => {
                menu.remove();
                this.showUserProfileModal(user);
            });
        }

        this.setTimeout(() => {
            const closeMenu = clickEvent => {
                if (!menu.contains(clickEvent.target)) {
                    menu.remove();
                    this.document.removeEventListener('click', closeMenu);
                }
            };
            this.document.addEventListener('click', closeMenu);
        }, 100);
    }

    showUserProfileModal(user) {
        const existingModal = this.document.getElementById('user-profile-modal');
        if (existingModal) existingModal.remove();

        const modal = this.document.createElement('div');
        modal.id = 'user-profile-modal';
        modal.className = 'modal-overlay';

        const displayName = user.name || user.email?.split('@')[0] || 'Пользователь';
        modal.innerHTML = `
            <div class="modal-container user-profile-modal-container">
                <div class="modal-header">
                    <h3>Информация о пользователе</h3>
                    <button class="modal-close close-user-profile">✕</button>
                </div>
                <div class="modal-body user-profile-modal-body">
                    <div class="user-avatar-circle">👤</div>
                    <div class="user-profile-info-row">
                        <label>Имя:</label>
                        <span>${this.escapeHtml(displayName)}</span>
                    </div>
                    <div class="user-profile-info-row">
                        <label>Email:</label>
                        <span>${this.escapeHtml(user.email || '')}</span>
                    </div>
                    <div class="user-profile-info-row">
                        <label>ID:</label>
                        <span>${this.escapeHtml(user.id?.slice(-8) || '')}</span>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn-primary start-chat-from-profile">Написать сообщение</button>
                    <button class="btn-secondary close-user-profile">Закрыть</button>
                </div>
            </div>
        `;

        this.document.body.appendChild(modal);
        modal.querySelectorAll('.close-user-profile').forEach(button => {
            button.addEventListener('click', () => modal.remove());
        });

        modal.addEventListener('click', event => {
            if (event.target === modal) modal.remove();
        });

        const startChatBtn = modal.querySelector('.start-chat-from-profile');
        startChatBtn.addEventListener('click', async () => {
            modal.remove();
            await this.openChatWithUser(user);
        });
    }
}

const userListController = new UserListController();

export { UserListController, userListController };
