import { state } from '../app.js';
import { screenManager } from '../ui.js';
import { settingsManager } from '../utils/settingsUtils.js';
import { themeManager } from '../utils/themeUtils.js';
import { DesktopClientApplication } from './DesktopClientApplication.js';

class DesktopClientCompositionRoot {
    constructor({
        state: appState = state,
        screenManager: screens = screenManager,
        themeManager: themes = themeManager,
        settingsManager: settings = settingsManager,
        configureChatCompositionRoot = async () => {
            const { chatCompositionRoot } = await import('./ChatCompositionRoot.js');
            chatCompositionRoot.configure();
        },
        stopMessageStream = async () => {
            const { messageStreamController } = await import('../handlers/chat/chat-messages.js');
            await messageStreamController.stopGlobalMessageStream();
        },
        Application = DesktopClientApplication
    } = {}) {
        this.state = appState;
        this.screenManager = screens;
        this.themeManager = themes;
        this.settingsManager = settings;
        this.configureChatCompositionRoot = configureChatCompositionRoot;
        this.stopMessageStream = stopMessageStream;
        this.Application = Application;
        this.isConfigured = false;
    }

    configure() {
        if (this.isConfigured) return;

        this.registerScreenHandlers();
        this.isConfigured = true;
    }

    registerScreenHandlers() {
        this.screenManager.registerHandler('chat', async () => {
            await this.configureChatCompositionRoot();
            const { chatController } = await import('../handlers/chat/index.js');
            await chatController.setup();
        });
        this.screenManager.registerHandler('loginRequest', async () => {
            const { loginRequestController } = await import('../handlers/loginRequestHandlers.js');
            loginRequestController.setup();
        });
        this.screenManager.registerHandler('loginVerify', async () => {
            const { loginVerifyController } = await import('../handlers/loginVerifyHandlers.js');
            loginVerifyController.setChatLifecycle({
                resetInitialization: async () => {
                    const { chatController } = await import('../handlers/chat/index.js');
                    chatController.resetInitialization();
                }
            });
            loginVerifyController.setup();
        });
        this.screenManager.registerHandler('profile', async () => {
            await this.configureChatCompositionRoot();
            const [profileModule, groupsModule] = await Promise.all([
                import('../handlers/profileHandlers.js'),
                import('../handlers/groups/index.js')
            ]);
            const { profileController } = profileModule;
            profileController.setGroupCreationController(groupsModule.groupCreationController);
            profileController.setChatLifecycle({
                cleanupForLogout: async () => {
                    const [sessionModule, chatModule] = await Promise.all([
                        import('../handlers/chat/chat-session.js'),
                        import('../handlers/chat/index.js')
                    ]);
                    await sessionModule.chatSessionService.cleanup();
                    chatModule.chatController.resetInitialization();
                }
            });
            profileController.setup();
        });
        this.screenManager.registerHandler('settings', async () => {
            const { settingsController } = await import('../handlers/settingsHandlers.js');
            settingsController.setup();
        });
    }

    createApplication() {
        this.configure();
        return new this.Application({
            state: this.state,
            screenManager: this.screenManager,
            themeManager: this.themeManager,
            settingsManager: this.settingsManager,
            stopMessageStream: this.stopMessageStream
        });
    }
}

const desktopClientCompositionRoot = new DesktopClientCompositionRoot();

export { DesktopClientCompositionRoot, desktopClientCompositionRoot };
