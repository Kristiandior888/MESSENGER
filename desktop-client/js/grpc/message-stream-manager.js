import { state as defaultState } from '../app.js';

class MessageStreamManager {
    constructor({
        state = defaultState,
        getClient,
        getMetadata = () => globalThis.window?.grpc?.Metadata,
        setTimeout: schedule = globalThis.setTimeout.bind(globalThis),
        clearTimeout: cancelSchedule = globalThis.clearTimeout.bind(globalThis)
    } = {}) {
        if (typeof getClient !== 'function') {
            throw new TypeError('MessageStreamManager requires a gRPC client provider');
        }

        this.state = state;
        this.getClient = getClient;
        this.getMetadata = getMetadata;
        this.setTimeout = schedule;
        this.clearTimeout = cancelSchedule;
        this.stream = null;
        this.messageHandler = null;
        this.startPromise = null;
        this.generation = 0;
        this.reconnectTimeout = null;
        this.shutdownTimeout = null;
        this.isShuttingDown = false;
        this.pendingStart = false;
    }

    async start(onMessage) {
        if (typeof onMessage === 'function') {
            this.messageHandler = onMessage;
        }

        if (this.stream || this.startPromise) {
            return this.stream || this.startPromise;
        }
        if (!this.messageHandler || !this.state.token) return null;
        if (this.isShuttingDown) {
            this.pendingStart = true;
            return null;
        }

        this.clearReconnectTimeout();
        const generation = this.generation;
        const startPromise = this.openStream(generation);
        this.startPromise = startPromise;

        try {
            return await startPromise;
        } finally {
            if (this.startPromise === startPromise) {
                this.startPromise = null;
            }
        }
    }

    async stop({ preserveHandler = false } = {}) {
        this.generation += 1;
        this.pendingStart = false;
        this.isShuttingDown = true;
        this.clearReconnectTimeout();
        this.clearShutdownTimeout();
        this.startPromise = null;

        if (!preserveHandler) {
            this.messageHandler = null;
        }

        const stream = this.stream;
        this.stream = null;
        if (stream) {
            try {
                stream.removeAllListeners();
                stream.cancel();
            } catch (error) {
                console.warn('Ошибка при отмене стрима:', error.message);
            }
        }

        this.shutdownTimeout = this.setTimeout(() => {
            this.isShuttingDown = false;
            this.shutdownTimeout = null;
            if (this.pendingStart && this.messageHandler) {
                this.pendingStart = false;
                this.start();
            }
        }, 1000);
    }

    async restart() {
        const messageHandler = this.messageHandler;
        if (!messageHandler) return null;

        await this.stop({ preserveHandler: true });
        return this.start(messageHandler);
    }

    async openStream(generation) {
        try {
            const client = await this.getClient();
            if (!this.isCurrentGeneration(generation)) return null;

            const chatIds = this.getChatIds();
            if (chatIds.length === 0) {
                console.log('Нет чатов для стрима, откладываем запуск');
                this.scheduleReconnect(2000, true);
                return null;
            }

            const Metadata = this.getMetadata();
            if (!Metadata) return null;

            if (typeof client?.StreamMessages !== 'function') {
                console.warn('⚠️ Метод StreamMessages не реализован на сервере');
                return null;
            }

            const metadata = new Metadata();
            if (this.state.token) {
                metadata.add('authorization', `Bearer ${this.state.token}`);
            }

            console.log('Запуск глобального стрима для чатов:', chatIds);
            const stream = client.StreamMessages({ chatids: chatIds }, metadata);
            if (!this.isCurrentGeneration(generation)) {
                stream.cancel();
                return null;
            }

            this.stream = stream;
            stream.on('data', message => this.handleMessage(stream, message));
            stream.on('error', error => this.handleStreamError(stream, error));
            stream.on('end', () => this.handleStreamEnd(stream));
            return stream;
        } catch (error) {
            if (!this.isCurrentGeneration(generation)) return null;

            console.error('❌ Ошибка запуска стрима:', error);
            this.scheduleReconnect(5000);
            return null;
        }
    }

    handleMessage(stream, message) {
        if (this.stream !== stream || this.isShuttingDown) return;
        console.log(`📨 Новое сообщение в чате ${message.chatid}:`, message);
        this.messageHandler?.(message);
    }

    handleStreamError(stream, error) {
        if (this.stream !== stream) return;

        this.stream = null;
        stream.removeAllListeners();
        if (this.isShuttingDown || error.code === 1) {
            console.log('Стрим отменён локально, игнорируем');
            return;
        }

        console.error('Ошибка стрима:', error);
        this.scheduleReconnect(5000);
    }

    handleStreamEnd(stream) {
        if (this.stream !== stream) return;

        this.stream = null;
        stream.removeAllListeners();
        console.log('Глобальный стрим завершен сервером');
        if (!this.isShuttingDown && this.getChatIds().length > 0) {
            this.scheduleReconnect(3000, true);
        }
    }

    scheduleReconnect(delay, requireChats = false) {
        this.clearReconnectTimeout();
        this.reconnectTimeout = this.setTimeout(() => {
            this.reconnectTimeout = null;
            if (requireChats && this.getChatIds().length === 0) return;
            if (this.messageHandler && this.state.token && !this.isShuttingDown) {
                this.start();
            }
        }, delay);
    }

    getChatIds() {
        return this.state.chats
            ?.map(chat => chat.id)
            .filter(id => id && !id.startsWith('temp_')) || [];
    }

    isCurrentGeneration(generation) {
        return generation === this.generation && !this.isShuttingDown;
    }

    clearReconnectTimeout() {
        if (!this.reconnectTimeout) return;
        this.clearTimeout(this.reconnectTimeout);
        this.reconnectTimeout = null;
    }

    clearShutdownTimeout() {
        if (!this.shutdownTimeout) return;
        this.clearTimeout(this.shutdownTimeout);
        this.shutdownTimeout = null;
    }
}

export { MessageStreamManager };
