class AppState {
    constructor() {
        this.isAuthenticated = false;
        this.currentUser = null;
        this.currentChat = null;
        this.userAvatar = null;
        this.chats = [];
        this.token = null;
    }

    resetForLaunch(storage) {
        this.isAuthenticated = false;
        this.clearAuthentication();

        ['token', 'userData', 'userAvatar', 'pendingEmail'].forEach(key => {
            storage.removeItem(key);
        });
    }

    clearAuthentication() {
        this.token = null;
        this.currentUser = null;
        this.userAvatar = null;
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

export { AppState, state };
