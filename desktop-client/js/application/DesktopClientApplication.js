class DesktopClientApplication {
    constructor({
        state,
        screenManager,
        themeManager,
        settingsManager,
        stopMessageStream,
        storage = globalThis.localStorage,
        document = globalThis.document,
        window = globalThis.window
    } = {}) {
        if (
            typeof state?.resetForLaunch !== 'function' ||
            typeof state?.persistAuthentication !== 'function' ||
            typeof screenManager?.initialize !== 'function' ||
            typeof screenManager?.show !== 'function' ||
            typeof themeManager?.initialize !== 'function' ||
            typeof settingsManager?.applyAll !== 'function'
        ) {
            throw new TypeError('DesktopClientApplication requires its application dependencies');
        }
        if (typeof stopMessageStream !== 'function') {
            throw new TypeError('DesktopClientApplication requires a message-stream cleanup callback');
        }

        this.state = state;
        this.screenManager = screenManager;
        this.themeManager = themeManager;
        this.settingsManager = settingsManager;
        this.stopMessageStream = stopMessageStream;
        this.storage = storage;
        this.document = document;
        this.window = window;
        this.isStarted = false;
    }

    start() {
        if (this.isStarted) return;
        this.isStarted = true;

        this.state.resetForLaunch(this.storage);
        this.themeManager.initialize();
        this.settingsManager.applyAll();

        this.document.addEventListener('DOMContentLoaded', () => this.initialize());
        this.window.addEventListener('beforeunload', () => this.persistAndStop());
    }

    async initialize() {
        console.log('Страница загружена, isAuthenticated =', this.state.isAuthenticated);
        await this.screenManager.initialize();

        const initialScreen = this.state.isAuthenticated ? 'chat' : 'loginRequest';
        await this.screenManager.show(initialScreen);
    }

    async persistAndStop() {
        try {
            this.state.persistAuthentication(this.storage);
        } catch (error) {
            console.error('Не удалось сохранить данные авторизации при закрытии:', error);
        }

        try {
            await this.stopMessageStream();
        } catch (error) {
            console.error('Не удалось остановить стрим сообщений при закрытии:', error);
        }
    }
}

export { DesktopClientApplication };
