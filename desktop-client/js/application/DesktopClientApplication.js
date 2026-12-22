import { state as defaultState } from '../app.js';
import { screenManager as defaultScreenManager } from '../ui.js';
import { themeManager as defaultThemeManager } from '../utils/themeUtils.js';
import { settingsManager as defaultSettingsManager } from '../utils/settingsUtils.js';

class DesktopClientApplication {
    constructor({
        state = defaultState,
        screenManager = defaultScreenManager,
        themeManager = defaultThemeManager,
        settingsManager = defaultSettingsManager,
        storage = globalThis.localStorage,
        document = globalThis.document,
        window = globalThis.window
    } = {}) {
        this.state = state;
        this.screenManager = screenManager;
        this.themeManager = themeManager;
        this.settingsManager = settingsManager;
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

    persistAndStop() {
        this.state.persistAuthentication(this.storage);

        import('../handlers/chat/chat-messages.js').then(module => {
            module.messageStreamController.stopGlobalMessageStream();
        });
    }
}

export { DesktopClientApplication };
