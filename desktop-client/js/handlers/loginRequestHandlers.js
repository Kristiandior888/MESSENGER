import { screenManager as defaultScreenManager } from '../ui.js';
import grpcService from '../grpc/grpc-service.js';
import { grpcServiceProvider } from './chat/grpc-init.js';

const STORAGE_KEYS = {
    PENDING_EMAIL: 'pendingEmail',
    SERVER_IP: 'serverIp',
    LAST_EMAIL: 'lastEmail'
};

class LoginRequestController {
    constructor({
        screenManager = defaultScreenManager,
        grpcService: service = grpcService,
        grpcServiceProvider: serviceProvider = grpcServiceProvider,
        storage = globalThis.localStorage,
        document = globalThis.document
    } = {}) {
        this.screenManager = screenManager;
        this.grpcService = service;
        this.grpcServiceProvider = serviceProvider;
        this.storage = storage;
        this.document = document;
        this.isRequesting = false;
        this.isSetup = false;
    }

    setup() {
        if (this.isSetup) return;

        console.log('🔧 setupLoginRequestHandlers вызвана');

        this.emailInput = this.document.getElementById('email');
        this.serverIpInput = this.document.getElementById('server-ip');
        this.requestBtn = this.document.getElementById('request-code-btn');
        this.errorDiv = this.document.getElementById('login-error');

        const savedEmail = this.storage.getItem(STORAGE_KEYS.LAST_EMAIL);
        const savedServerIp = this.storage.getItem(STORAGE_KEYS.SERVER_IP);

        if (savedEmail && this.emailInput) {
            this.emailInput.value = savedEmail;
        }

        if (savedServerIp && this.serverIpInput) {
            this.serverIpInput.value = savedServerIp;
        }

        if (!this.requestBtn) {
            console.error('Кнопка запроса кода не найдена');
            return;
        }

        this.requestBtn.addEventListener('click', () => this.handleRequestCode());

        if (this.emailInput) {
            this.emailInput.addEventListener('keypress', event => {
                if (event.key === 'Enter') this.handleRequestCode();
            });
            this.emailInput.addEventListener('input', () => this.clearError());
        }

        if (this.serverIpInput) {
            this.serverIpInput.addEventListener('keypress', event => {
                if (event.key === 'Enter') this.handleRequestCode();
            });
        }

        this.isSetup = true;
    }

    clearError() {
        if (this.errorDiv) {
            this.errorDiv.style.display = 'none';
            this.errorDiv.textContent = '';
        }
        if (this.emailInput) {
            this.emailInput.classList.remove('error');
        }
    }

    showError(message) {
        if (this.errorDiv) {
            this.errorDiv.textContent = message;
            this.errorDiv.style.display = 'block';
        }
        if (this.emailInput) {
            this.emailInput.classList.add('error');
        }
    }

    async handleRequestCode() {
        if (this.isRequesting) return;

        const email = this.emailInput?.value.trim() || '';
        const serverIp = this.serverIpInput?.value.trim() || '';

        if (!email) {
            this.showError('Введите email');
            this.emailInput?.focus();
            return;
        }

        const emailRegex = /^[^\s@]+@([^\s@]+\.)+[^\s@]+$/;
        if (!emailRegex.test(email)) {
            this.showError('Введите корректный email');
            this.emailInput?.focus();
            return;
        }

        this.storage.setItem(STORAGE_KEYS.LAST_EMAIL, email);

        if (serverIp) {
            this.storage.setItem(STORAGE_KEYS.SERVER_IP, serverIp);
            await this.grpcServiceProvider.updateServerAddress(serverIp);
        }

        this.isRequesting = true;
        this.requestBtn.textContent = 'Отправка...';
        this.requestBtn.disabled = true;
        this.clearError();

        try {
            console.log('📡 Запрос кода на email:', email);
            const response = await this.grpcService.requestEmailCode(email);
            console.log('📨 Ответ сервера:', response);

            if (response.success) {
                this.storage.setItem(STORAGE_KEYS.PENDING_EMAIL, email);
                await this.screenManager.show('loginVerify');

                const verifyEmailSpan = this.document.getElementById('verify-email');
                if (verifyEmailSpan) {
                    verifyEmailSpan.textContent = email;
                }
            } else {
                this.showError(response.error || 'Не удалось отправить код');
            }
        } catch (error) {
            console.error('❌ Ошибка:', error);
            this.showError(error.message || 'Ошибка соединения с сервером');
        } finally {
            this.isRequesting = false;
            this.requestBtn.textContent = 'Получить код';
            this.requestBtn.disabled = false;
        }
    }
}

const loginRequestController = new LoginRequestController();

export { LoginRequestController, loginRequestController };
