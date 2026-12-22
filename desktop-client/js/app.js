class ChatStore {
    #chats = [];
    #currentChat = null;
    #userAvatar = null;
    #subscribers = new Set();

    get chats() {
        return [...this.#chats];
    }

    get currentChat() {
        return this.#currentChat;
    }

    get userAvatar() {
        return this.#userAvatar;
    }

    setChats(chats) {
        if (!Array.isArray(chats)) {
            throw new TypeError('ChatStore.setChats expects an array');
        }
        this.#chats = [...chats];
        this.publish();
    }

    addChat(chat) {
        this.#chats = [chat, ...this.#chats];
        this.publish();
        return chat;
    }

    removeChat(chatId) {
        const index = this.#chats.findIndex(chat => chat.id === chatId);
        if (index === -1) return false;

        this.#chats = this.#chats.filter(chat => chat.id !== chatId);
        this.publish();
        return true;
    }

    updateChat(chatId, updates) {
        const chat = this.#chats.find(item => item.id === chatId);
        if (!chat) return null;

        Object.assign(chat, updates);
        this.publish();
        return chat;
    }

    setCurrentChat(chatId) {
        if (this.#currentChat === chatId) return;
        this.#currentChat = chatId;
        this.publish();
    }

    setUserAvatar(avatar) {
        if (this.#userAvatar === avatar) return;
        this.#userAvatar = avatar;
        this.publish();
    }

    reset() {
        this.#chats = [];
        this.#currentChat = null;
        this.#userAvatar = null;
        this.publish();
    }

    subscribe(listener) {
        if (typeof listener !== 'function') {
            throw new TypeError('ChatStore.subscribe expects a function');
        }
        this.#subscribers.add(listener);
        return () => this.#subscribers.delete(listener);
    }

    publish() {
        const snapshot = Object.freeze({
            chats: Object.freeze([...this.#chats]),
            currentChat: this.#currentChat,
            userAvatar: this.#userAvatar
        });
        for (const subscriber of this.#subscribers) {
            subscriber(snapshot);
        }
    }
}

class AppState {
    #isAuthenticated = false;
    #currentUser = null;
    #token = null;

    constructor() {
        this.chatStore = new ChatStore();
    }

    get isAuthenticated() {
        return this.#isAuthenticated;
    }

    get currentUser() {
        return this.#currentUser;
    }

    get token() {
        return this.#token;
    }

    get chats() {
        return this.chatStore.chats;
    }

    get currentChat() {
        return this.chatStore.currentChat;
    }

    get userAvatar() {
        return this.chatStore.userAvatar;
    }

    resetForLaunch(storage) {
        this.clearAuthentication();

        ['token', 'userData', 'userAvatar', 'pendingEmail'].forEach(key => {
            storage.removeItem(key);
        });
    }

    authenticate(user, token) {
        this.#isAuthenticated = true;
        this.#currentUser = user;
        this.#token = token;
    }

    clearAuthentication() {
        this.#isAuthenticated = false;
        this.#currentUser = null;
        this.#token = null;
        this.chatStore.reset();
    }

    persistAuthentication(storage) {
        if (!this.isAuthenticated || !this.currentUser || !this.token) {
            return;
        }

        storage.setItem('token', this.token);
        storage.setItem('userData', JSON.stringify(this.currentUser));
    }
}

const state = new AppState();

export { AppState, ChatStore, state };
