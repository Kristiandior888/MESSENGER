import { state } from '../../app.js';
import { escapeHtml } from '../../utils/domUtils.js';
import { getDisplayableAvatarUrl } from '../../utils/avatarUtils.js';
import { isGroupChat } from '../../utils/chatUtils.js';
import { notificationService } from '../../utils/notificationUtils.js';

class GroupInfoController {
    constructor({
        state: appState = state,
        chatStore = appState.chatStore,
        document = globalThis.document,
        loadPage = page => globalThis.window.require('electron').ipcRenderer.invoke('screens:load', page),
        chatListController = null,
        escapeHtml: escape = escapeHtml,
        isGroupChat: isGroup = isGroupChat,
        notificationService: notifications = notificationService
    } = {}) {
        this.state = appState;
        this.chatStore = chatStore;
        this.document = document;
        this.loadPage = loadPage;
        this.chatListController = chatListController;
        this.escapeHtml = escape;
        this.isGroupChat = isGroup;
        this.notificationService = notifications;
    }

    setChatListController(chatListController) {
        this.chatListController = chatListController;
    }

    async show(groupId) {
        const group = this.state.chats?.find(chat => chat.id === groupId);
        if (!group || !this.isGroupChat(group)) {
            console.error('Группа не найдена или это не групповой чат');
            return;
        }

        try {
            const html = await this.loadPage('pages/group-info.html');
            const modalContainer = this.document.createElement('div');
            modalContainer.innerHTML = html;

            const modalElement = modalContainer.querySelector('#group-info-modal');
            if (!modalElement) {
                console.error('Не удалось найти #group-info-modal в загруженном HTML');
                return;
            }

            this.document.body.appendChild(modalElement);
            await this.setupModalHandlers(group);
        } catch (error) {
            console.error('Ошибка загрузки окна информации о группе:', error);
            this.notificationService.showErrorToast('Не удалось загрузить информацию о группе');
        }
    }

    async setupModalHandlers(group) {
        const modal = this.document.getElementById('group-info-modal');
        const closeBtn = this.document.getElementById('close-group-info');
        const closeBtn2 = this.document.getElementById('close-group-info-btn');
        const groupName = this.document.getElementById('modal-group-name');
        const notificationsCheckbox = this.document.getElementById('group-notifications');
        const pinnedCheckbox = this.document.getElementById('group-pinned');
        const participantsList = this.document.getElementById('participants-list');
        const participantsCount = this.document.getElementById('participants-count');

        if (!modal) {
            console.error('Модальное окно не найдено');
            return;
        }

        if (groupName) {
            groupName.textContent = group.name || 'Групповой чат';
        }

        if (notificationsCheckbox) {
            notificationsCheckbox.checked = group.notifications !== false;
            notificationsCheckbox.addEventListener('change', event => {
                this.chatStore.updateChat(group.id, { notifications: event.target.checked });
                console.log(`Уведомления для группы ${group.name}: ${event.target.checked}`);
            });
        }

        if (pinnedCheckbox) {
            pinnedCheckbox.checked = group.pinned || false;
            pinnedCheckbox.addEventListener('change', event => {
                this.chatStore.updateChat(group.id, { pinned: event.target.checked });
                if (!this.chatListController) {
                    throw new Error('ChatListController не настроен для GroupInfoController');
                }
                this.chatListController.updateChatsList();
                console.log(`Закрепление для группы ${group.name}: ${event.target.checked}`);
            });
        }

        await this.loadAndRenderParticipants(group, participantsList, participantsCount);

        const closeModal = () => modal.remove();
        if (closeBtn) closeBtn.addEventListener('click', closeModal);
        if (closeBtn2) closeBtn2.addEventListener('click', closeModal);
        modal.addEventListener('click', event => {
            if (event.target === modal) closeModal();
        });
    }

    async loadAndRenderParticipants(group, participantsList, participantsCount) {
        if (!participantsList) return;

        try {
            const participants = (group.participants || []).map(user => ({
                id: user.id,
                name: user.name || user.email?.split('@')[0] || 'Пользователь',
                email: user.email || '',
                avatar: user.avatar_url || null,
                isCreator: user.id === group.created_by
            }));

            if (participantsCount) {
                participantsCount.textContent = participants.length;
            }

            if (participants.length === 0) {
                participantsList.innerHTML = '<div class="no-contacts">Нет данных об участниках</div>';
                return;
            }

            this.renderParticipantsList(participantsList, participants);
        } catch (error) {
            console.error('Ошибка отображения участников группы:', error);
            participantsList.innerHTML = '<div class="no-contacts">Ошибка загрузки участников</div>';
        }
    }

    renderParticipantsList(container, participants) {
        container.innerHTML = '';
        participants.forEach(participant => {
            const item = this.document.createElement('div');
            item.className = 'participant-item';
            const avatarUrl = getDisplayableAvatarUrl(participant.avatar);
            item.innerHTML = `
                <div class="participant-avatar">
                    ${avatarUrl
                        ? `<img src="${avatarUrl}" alt="avatar">`
                        : '👤'}
                </div>
                <div class="participant-info">
                    <div class="participant-name">
                        ${this.escapeHtml(participant.name)}
                        ${participant.isCreator ? '<span class="creator-badge" title="Создатель группы">👑</span>' : ''}
                    </div>
                    <div class="participant-email">${this.escapeHtml(participant.email)}</div>
                </div>
            `;
            const avatar = item.querySelector('.participant-avatar img');
            if (avatar) {
                avatar.addEventListener('error', () => {
                    avatar.remove();
                    item.querySelector('.participant-avatar').textContent = '👤';
                }, { once: true });
            }
            container.appendChild(item);
        });
    }
}

const groupInfoController = new GroupInfoController();

export { GroupInfoController, groupInfoController };
