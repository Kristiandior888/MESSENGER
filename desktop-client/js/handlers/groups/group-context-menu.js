import { state as defaultState } from '../../app.js';
import { getChatDisplayName, isGroupChat } from '../../utils/chatUtils.js';
import { escapeHtml } from '../../utils/domUtils.js';
import { groupInfoController } from './group-info.js';
import { groupActionsController } from './group-actions.js';

class ChatContextMenuController {
    constructor({
        state = defaultState,
        chatStore = state.chatStore,
        document = globalThis.document,
        confirm: confirmAction = globalThis.confirm.bind(globalThis),
        getChatDisplayName: getDisplayName = getChatDisplayName,
        isGroupChat: isGroup = isGroupChat,
        escapeHtml: escape = escapeHtml,
        chatListController = null,
        groupInfoController: groupInfo = groupInfoController,
        groupActionsController: groupActions = groupActionsController,
        setTimeout: schedule = globalThis.setTimeout.bind(globalThis)
    } = {}) {
        this.chatStore = chatStore;
        this.document = document;
        this.confirm = confirmAction;
        this.getChatDisplayName = getDisplayName;
        this.isGroupChat = isGroup;
        this.escapeHtml = escape;
        this.chatListController = chatListController;
        this.groupInfoController = groupInfo;
        this.groupActionsController = groupActions;
        this.setTimeout = schedule;
    }

    setChatListController(chatListController) {
        this.chatListController = chatListController;
    }

    show(event, chat) {
        event.preventDefault();
        event.stopPropagation();

        const existingMenu = this.document.querySelector('.chat-context-menu');
        if (existingMenu) existingMenu.remove();

        const menu = this.createMenuElement();
        menu.appendChild(this.createNotificationsItem(chat));
        menu.appendChild(this.createPinItem(chat));
        menu.appendChild(this.createSeparator());

        if (this.isGroupChat(chat)) {
            menu.appendChild(this.createGroupInfoItem(chat));
            menu.appendChild(this.createLeaveGroupItem(chat));
        } else {
            menu.appendChild(this.createClearHistoryItem(chat));
        }

        this.positionAndAttachMenu(menu, event);
    }

    createMenuItem(text, onClick, isDanger = false) {
        const item = this.document.createElement('div');
        item.className = 'context-menu-item' + (isDanger ? ' danger' : '');
        item.innerHTML = `<span>${this.escapeHtml(text)}</span>`;
        item.addEventListener('click', onClick);
        return item;
    }

    createSeparator() {
        const separator = this.document.createElement('div');
        separator.className = 'context-menu-separator';
        return separator;
    }

    createNotificationsItem(chat) {
        const isMuted = chat.notifications === false;
        const text = isMuted ? '🔔 Включить уведомления' : '🔕 Выключить уведомления';

        return this.createMenuItem(text, () => {
            const notifications = !isMuted;
            this.chatStore.updateChat(chat.id, { notifications });
            console.log(`Уведомления для ${chat.name}: ${notifications}`);
        });
    }

    createPinItem(chat) {
        const text = chat.pinned ? '📌 Открепить чат' : '📌 Закрепить чат';
        return this.createMenuItem(text, () => {
            this.chatStore.updateChat(chat.id, { pinned: !chat.pinned });
            if (!this.chatListController) {
                throw new Error('ChatListController не настроен для ChatContextMenuController');
            }
            this.chatListController.updateChatsList();
        });
    }

    createGroupInfoItem(chat) {
        return this.createMenuItem('ℹ Информация о группе', () => {
            this.groupInfoController.show(chat.id);
        });
    }

    createLeaveGroupItem(chat) {
        const displayName = this.getChatDisplayName(chat);
        return this.createMenuItem('Выйти из группы', async () => {
            if (this.confirm(`Выйти из группы "${displayName}"?`)) {
                await this.groupActionsController.leaveGroup(chat.id);
            }
        }, true);
    }

    createClearHistoryItem(chat) {
        const displayName = this.getChatDisplayName(chat);
        return this.createMenuItem('Очистить историю', () => {
            if (this.confirm(`Очистить историю чата с ${displayName}?`)) {
                this.groupActionsController.clearChatHistory(chat.id);
            }
        }, true);
    }

    createMenuElement() {
        const menu = this.document.createElement('div');
        menu.className = 'chat-context-menu';
        return menu;
    }

    positionAndAttachMenu(menu, event) {
        this.document.body.appendChild(menu);
        menu.style.top = event.clientY + 'px';
        menu.style.left = event.clientX + 'px';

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
}

const chatContextMenuController = new ChatContextMenuController();

export { ChatContextMenuController, chatContextMenuController };
