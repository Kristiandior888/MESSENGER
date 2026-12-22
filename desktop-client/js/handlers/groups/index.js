import { state } from '../../app.js';
import { getChatDisplayName, isGroupChat } from '../../utils/chatUtils.js';
import { escapeHtml } from '../../utils/domUtils.js';
import { groupCreationController } from './create-group.js';
import { chatContextMenuController } from './group-context-menu.js';
import { groupActionsController } from './group-actions.js';
import { groupInfoController } from './group-info.js';

class ChatListController {
    constructor({
        state: appState = state,
        chatStore = appState.chatStore,
        document = globalThis.document,
        chatContextMenuController: contextMenu = chatContextMenuController,
        createChatItemElement,
        createUserListItem,
        getAllUsersFromCache,
        loadMessagesFromServer
    } = {}) {
        this.state = appState;
        this.chatStore = chatStore;
        this.document = document;
        this.chatContextMenuController = contextMenu;
        this.createChatItemElement = createChatItemElement;
        this.createUserListItem = createUserListItem;
        this.getAllUsersFromCache = getAllUsersFromCache;
        this.loadMessagesFromServer = loadMessagesFromServer;
    }

    setDependencies({
        createChatItemElement,
        createUserListItem,
        getAllUsersFromCache,
        loadMessagesFromServer,
        chatContextMenuController
    }) {
        this.createChatItemElement = createChatItemElement;
        this.createUserListItem = createUserListItem;
        this.getAllUsersFromCache = getAllUsersFromCache;
        this.loadMessagesFromServer = loadMessagesFromServer;
        this.chatContextMenuController = chatContextMenuController;
    }

    async updateChatsList() {
        const chatsList = this.document.getElementById('chats-list')
            || this.document.querySelector('.chats-list');
        if (!chatsList) return;

        chatsList.innerHTML = '';
        const sortedChats = [...(this.state.chats || [])].sort((first, second) => {
            if (first.pinned && !second.pinned) return -1;
            if (!first.pinned && second.pinned) return 1;
            return (first.name || '').localeCompare(second.name || '');
        });

        for (const chat of sortedChats) {
            chatsList.appendChild(await this.createChatItemElement(chat));
        }

        const usersWithoutChats = this.getUsersWithoutChats(await this.getAllUsersFromCache());
        for (const user of usersWithoutChats) {
            chatsList.appendChild(await this.createUserListItem(user));
        }

        if (sortedChats.length === 0 && usersWithoutChats.length === 0) {
            chatsList.innerHTML = '<div class="no-chats">Нет других пользователей в системе</div>';
            return;
        }

        if (this.state.currentChat) {
            const activeChat = chatsList.querySelector(
                `.chat-item[data-chat-id="${this.state.currentChat}"], .chat-item[data-user-id="${this.state.currentChat}"]`
            );
            if (activeChat) {
                activeChat.classList.add('active');
            }
        }

        console.log(
            `✅ Список чатов обновлен: ${sortedChats.length} чатов, ${usersWithoutChats.length} пользователей без чатов`
        );
    }

    getUsersWithoutChats(allUsers) {
        if (!this.state.currentUser || !allUsers || allUsers.length === 0) return [];

        const existingUserIds = new Set();
        for (const chat of (this.state.chats || [])) {
            if (chat.type === 'GROUP' || chat.type === 1) continue;

            if (chat.other_user_id) {
                existingUserIds.add(chat.other_user_id);
            }

            if (Array.isArray(chat.participants)) {
                for (const participant of chat.participants) {
                    if (participant.id !== this.state.currentUser.id) {
                        existingUserIds.add(participant.id);
                    }
                }
            }
        }

        return allUsers.filter(user =>
            user.id !== this.state.currentUser.id &&
            !existingUserIds.has(user.id)
        );
    }

    createChatListItem(chat) {
        const chatItem = this.document.createElement('div');
        chatItem.className = `chat-item ${this.state.currentChat === chat.id ? 'active' : ''}`;
        chatItem.setAttribute('data-chat-id', chat.id);

        const displayName = getChatDisplayName(chat);
        const pinIcon = chat.pinned ? '📌 ' : '';
        const typeIcon = isGroupChat(chat) ? '👥 ' : '💬 ';
        const unreadBadge = chat.unread_count > 0
            ? `<span class="unread-badge">${chat.unread_count}</span>`
            : '';

        chatItem.innerHTML = `
            <div class="chat-item-row">
                <div class="chat-item-name">
                    <span class="chat-type-icon">${typeIcon}</span>
                    <span class="chat-name-span">${pinIcon}${escapeHtml(displayName)}</span>
                </div>
                ${unreadBadge}
            </div>
        `;

        chatItem.addEventListener('click', async () => {
            this.document.querySelectorAll('.chat-item').forEach(item => item.classList.remove('active'));
            chatItem.classList.add('active');
            this.chatStore.setCurrentChat(chat.id);
            await this.loadMessagesFromServer(chat.id);
        });

        chatItem.addEventListener('contextmenu', event => {
            event.preventDefault();
            event.stopPropagation();
            this.chatContextMenuController.show(event, chat);
        });

        return chatItem;
    }
}

const chatListController = new ChatListController();

export {
    ChatListController,
    chatListController,
    groupCreationController,
    groupInfoController,
    chatContextMenuController,
    groupActionsController
};
