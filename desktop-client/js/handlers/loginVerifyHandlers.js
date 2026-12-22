import { state } from '../app.js';
import { screenManager as defaultScreenManager } from '../ui.js';
import grpcService from '../grpc/grpc-service.js';

class LoginVerifyController {
    constructor({
        state: appState = state,
        chatStore = appState.chatStore,
        screenManager = defaultScreenManager,
        grpcService: service = grpcService,
        storage = globalThis.localStorage,
        document = globalThis.document
    } = {}) {
        this.state = appState;
        this.chatStore = chatStore;
        this.screenManager = screenManager;
        this.grpcService = service;
        this.storage = storage;
        this.document = document;
        this.isVerifying = false;
        this.isInitialized = false;
        this.chatLifecycle = null;
    }

    setChatLifecycle(chatLifecycle) {
        if (typeof chatLifecycle?.resetInitialization !== 'function') {
            throw new TypeError('LoginVerifyController requires a chat initialization reset callback');
        }
        this.chatLifecycle = chatLifecycle;
    }

    async resetChatInitialization() {
        if (!this.chatLifecycle) {
            throw new Error('Chat lifecycle is not configured for LoginVerifyController');
        }
        await this.chatLifecycle.resetInitialization();
    }

    setup() {
        console.log('setupLoginVerifyHandlers вызвана');

        if (this.isInitialized) {
            const emailSpan = this.document.getElementById('verify-email');
            const pendingEmail = this.storage.getItem('pendingEmail');
            if (emailSpan && pendingEmail) {
                emailSpan.textContent = pendingEmail;
            }
            return;
        }

        this.codeInput = this.document.getElementById('verify-code');
        this.verifyBtn = this.document.getElementById('verify-code-btn');
        this.backBtn = this.document.getElementById('back-to-email-btn');
        this.errorDiv = this.document.getElementById('verify-error');
        this.emailSpan = this.document.getElementById('verify-email');

        if (!this.verifyBtn || !this.codeInput) {
            console.error('Элементы экрана верификации не найдены');
            return;
        }

        const pendingEmail = this.storage.getItem('pendingEmail');
        if (this.emailSpan && pendingEmail) {
            this.emailSpan.textContent = pendingEmail;
        }

        const newVerifyBtn = this.verifyBtn.cloneNode(true);
        this.verifyBtn.parentNode.replaceChild(newVerifyBtn, this.verifyBtn);
        this.verifyBtn = newVerifyBtn;

        if (this.backBtn) {
            const newBackBtn = this.backBtn.cloneNode(true);
            this.backBtn.parentNode.replaceChild(newBackBtn, this.backBtn);
            this.backBtn = newBackBtn;
            this.backBtn.addEventListener('click', event => this.handleBack(event));
        }

        this.verifyBtn.addEventListener('click', () => this.handleVerify());
        this.codeInput.addEventListener('keydown', event => {
            if (event.key === 'Enter') {
                event.preventDefault();
                this.handleVerify();
            }
        });
        this.codeInput.addEventListener('input', () => this.clearError());

        this.isInitialized = true;
        console.log('✅ Обработчики верификации настроены');
    }

    clearError() {
        if (this.errorDiv) {
            this.errorDiv.style.display = 'none';
            this.errorDiv.textContent = '';
        }
        if (this.codeInput) {
            this.codeInput.classList.remove('error');
        }
    }

    showError(message) {
        if (this.errorDiv) {
            this.errorDiv.textContent = message;
            this.errorDiv.style.display = 'block';
        }
        if (this.codeInput) {
            this.codeInput.classList.add('error');
        }
    }

    async handleVerify() {
        if (this.isVerifying) return;

        const code = this.codeInput?.value.trim() || '';
        const email = this.storage.getItem('pendingEmail');

        if (!email) {
            this.showError('Email не найден. Попробуйте начать заново.');
            return;
        }

        if (!code || code.length < 4) {
            this.showError('Введите код из письма');
            this.codeInput?.focus();
            return;
        }

        this.isVerifying = true;
        this.verifyBtn.textContent = 'Проверка...';
        this.verifyBtn.disabled = true;
        this.clearError();

        try {
            console.log('📡 Проверка кода для:', email);
            const response = await this.grpcService.verifyEmailCode(email, code);

            if (response.success && response.user) {
                const currentUser = {
                    id: response.user.id,
                    email: response.user.email,
                    name: response.user.name || response.user.email.split('@')[0],
                    avatar_url: response.user.avatar_url
                };
                this.state.authenticate(currentUser, response.token);
                this.chatStore.setCurrentChat(null);

                this.state.persistAuthentication(this.storage);
                this.storage.removeItem('pendingEmail');

                console.log('Добро пожаловать,', this.state.currentUser.name);

                await this.resetChatInitialization();
                await this.screenManager.show('chat');
            } else {
                this.showError(response.error || 'Неверный код подтверждения');
                this.clearCode();
            }
        } catch (error) {
            console.error('Ошибка проверки кода:', error);
            this.showError('Ошибка соединения с сервером');
            this.clearCode();
        } finally {
            this.isVerifying = false;
            this.verifyBtn.textContent = 'Войти';
            this.verifyBtn.disabled = false;
        }
    }

    async handleBack(event) {
        if (event) {
            event.preventDefault();
            event.stopPropagation();
        }
        console.log('🔙 Возврат к вводу email');

        this.storage.removeItem('pendingEmail');
        if (this.codeInput) this.codeInput.value = '';
        this.clearError();

        try {
            await this.resetChatInitialization();
        } catch (error) {
            console.warn('Не удалось сбросить инициализацию чата:', error);
        }

        await this.screenManager.show('loginRequest');
    }

    clearCode() {
        if (this.codeInput) {
            this.codeInput.value = '';
            this.codeInput.focus();
        }
    }
}

const loginVerifyController = new LoginVerifyController();

export { LoginVerifyController, loginVerifyController };
