import { messageRenderer } from '../../utils/messageUtils.js';
import { grpcServiceProvider } from './grpc-init.js';
import { chatSessionService as defaultChatSessionService } from './chat-session.js';
import { fileAttachmentController } from './chat-files.js';
import { notificationService } from '../../utils/notificationUtils.js';
import { confirmModalService } from '../../utils/confirmModal.js';

const { ipcRenderer } = require('electron');

class MessageSendController {
    constructor({
        document = globalThis.document,
        ipcRenderer: ipc = ipcRenderer,
        grpcServiceProvider: grpcProvider = grpcServiceProvider,
        chatSessionService = defaultChatSessionService,
        fileAttachmentController: fileAttachments = fileAttachmentController,
        messageRenderer: renderer = messageRenderer,
        notificationService: notifications = notificationService,
        confirmModalService: confirmations = confirmModalService
    } = {}) {
        this.document = document;
        this.ipcRenderer = ipc;
        this.grpcServiceProvider = grpcProvider;
        this.chatSessionService = chatSessionService;
        this.fileAttachmentController = fileAttachments;
        this.messageRenderer = renderer;
        this.notificationService = notifications;
        this.confirmModalService = confirmations;
        this.isSending = false;
        this.pendingMessages = new Map();
    }

    autoResizeTextarea(textarea) {
        if (!textarea) return;
        textarea.style.height = 'auto';
        const newHeight = Math.min(textarea.scrollHeight, 200);
        textarea.style.height = newHeight + 'px';
        textarea.style.overflowY = textarea.scrollHeight > 200 ? 'auto' : 'hidden';
    }

    async uploadAttachedFilesToServer(service, filesToSend) {
        if (!filesToSend || filesToSend.length === 0) return [];

        const serverFileIds = [];

        for (const fileEntry of filesToSend) {
            if (!fileEntry.file) {
                console.warn('Нет оригинального File-объекта для', fileEntry.name, '— пропускаем');
                continue;
            }

            try {
                console.log(` Загрузка файла на сервер: ${fileEntry.name}`);
                const serverFileId = await service.uploadFile(fileEntry.file);
                serverFileIds.push(serverFileId);
                console.log(` Файл загружен: ${fileEntry.name} → ${serverFileId}`);
            } catch (error) {
                console.error(` Не удалось загрузить файл ${fileEntry.name}:`, error);
                throw new Error(`Не удалось загрузить файл ${fileEntry.name} на сервер`);
            }
        }

        return serverFileIds;
    }

    resolveMessageType(text, files) {
        if (!files || files.length === 0) return 'TEXT';

        const hasImage = files.some(file =>
            file.type?.startsWith('image/') ||
            /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(file.name)
        );

        return hasImage ? 'IMAGE' : 'FILE';
    }

    async sendMessage() {
        if (this.isSending) return;

        const messageField = this.document.getElementById('message-field');
        if (!messageField) return;

        const text = messageField.value.trim();
        const hasFiles = this.fileAttachmentController.attachedFiles.length > 0;
        if (!text && !hasFiles) return;

        if (text) {
            try {
                const checkResult = await this.ipcRenderer.invoke('ai:check-message', text);

                if (!checkResult.isClean) {
                    const wantRewrite = await this.confirmModalService.show({
                        title: 'Найдены нежелательные слова',
                        message: `В сообщении найдены нежелательные слова: ${checkResult.violations.join(', ')}.\n\nПереформулировать сообщение в корпоративном стиле?`,
                        confirmText: 'Переформулировать',
                        cancelText: 'Отмена',
                        icon: '✍️'
                    });

                    if (wantRewrite) {
                        messageField.disabled = true;
                        messageField.placeholder = 'Нейросеть переформулирует текст, подождите...';

                        const rewriteResult = await this.ipcRenderer.invoke('ai:rewrite-message', {
                            text,
                            reason: 'on-send'
                        });

                        messageField.value = rewriteResult.suggested;
                        messageField.disabled = false;
                        messageField.placeholder = 'Написать сообщение...';
                        this.autoResizeTextarea(messageField);
                        messageField.focus();
                        return;
                    }
                }
            } catch (error) {
                console.warn('Ошибка проверки слов:', error);
            }
        }

        const chatId = this.chatSessionService.getCurrentChat();
        if (!chatId) {
            globalThis.alert('Сначала выберите чат');
            return;
        }

        this.isSending = true;
        const filesToSend = [...this.fileAttachmentController.attachedFiles];
        this.fileAttachmentController.clear();
        const tempId = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        this.pendingMessages.set(tempId, { text, files: filesToSend, chatId });
        this.messageRenderer.addMessage(text, 'sent', true, 'sending', filesToSend, tempId);

        messageField.value = '';
        this.autoResizeTextarea(messageField);

        try {
            const { service } = await this.grpcServiceProvider.getService();
            let serverFileIds = [];
            if (hasFiles) {
                serverFileIds = await this.uploadAttachedFilesToServer(service, filesToSend);
            }
            const messageType = this.resolveMessageType(text, filesToSend);
            const response = await service.sendMessage(chatId, text, messageType, serverFileIds);

            if (response.success && response.message) {
                const realMessageId = response.message.id;
                const tempMessage = this.document.querySelector(`.message[data-message-id="${tempId}"]`);
                if (tempMessage) tempMessage.remove();

                const existingMessage = this.document.querySelector(`.message[data-message-id="${realMessageId}"]`);
                if (!existingMessage) {
                    this.messageRenderer.addMessage(text, 'sent', true, 'sent', filesToSend, realMessageId);
                } else {
                    const statusSpan = existingMessage.querySelector('.message-status');
                    if (statusSpan) statusSpan.className = 'message-status sent';
                }
                this.pendingMessages.delete(tempId);
            } else {
                this.updateTempMessageStatus(tempId, 'error');
                this.notificationService.showErrorToast('Не удалось отправить сообщение');
                if (!hasFiles) {
                    messageField.value = text;
                    this.autoResizeTextarea(messageField);
                }
            }
        } catch (error) {
            console.error('Ошибка отправки:', error);
            this.updateTempMessageStatus(tempId, 'error');
            this.notificationService.showErrorToast(error.message || 'Не удалось отправить сообщение');
            if (!hasFiles) {
                messageField.value = text;
                this.autoResizeTextarea(messageField);
            }
        } finally {
            this.isSending = false;
            globalThis.setTimeout(() => {
                this.pendingMessages.forEach((_, id) => {
                    const element = this.document.querySelector(`.message[data-message-id="${id}"]`);
                    if (element) element.remove();
                    this.pendingMessages.delete(id);
                });
            }, 5000);
        }
    }

    updateTempMessageStatus(tempId, newStatus) {
        const tempMessage = this.document.querySelector(`.message[data-message-id="${tempId}"]`);
        if (!tempMessage) return;

        const statusSpan = tempMessage.querySelector('.message-status');
        if (statusSpan) {
            statusSpan.className = `message-status ${newStatus}`;
        }
    }

    setup() {
        console.log('🔧 Настройка отправки сообщений');

        const sendBtn = this.document.getElementById('send-btn');
        const rewriteBtn = this.document.getElementById('rewrite-btn');
        let messageField = this.document.getElementById('message-field');

        if (!sendBtn || !messageField) return;

        const newSendBtn = sendBtn.cloneNode(true);
        sendBtn.parentNode.replaceChild(newSendBtn, sendBtn);

        const newMessageField = messageField.cloneNode(true);
        messageField.parentNode.replaceChild(newMessageField, messageField);
        messageField = newMessageField;

        messageField.addEventListener('input', () => this.autoResizeTextarea(messageField));
        messageField.addEventListener('keydown', event => {
            if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                this.sendMessage();
            }
        });

        newSendBtn.addEventListener('click', event => {
            event.preventDefault();
            event.stopPropagation();
            this.sendMessage();
        });

        if (rewriteBtn) {
            const newRewriteBtn = rewriteBtn.cloneNode(true);
            rewriteBtn.parentNode.replaceChild(newRewriteBtn, rewriteBtn);
            newRewriteBtn.addEventListener('click', async event => {
                event.preventDefault();
                event.stopPropagation();
                await this.rewriteMessage(newRewriteBtn, messageField);
            });
        } else {
            console.error('Кнопка #rewrite-btn не найдена в DOM!');
        }

        globalThis.setTimeout(() => this.autoResizeTextarea(messageField), 0);
        console.log('Отправка сообщений и нейросеть настроены');
    }

    async rewriteMessage(button, messageField) {
        console.log('✨ Кнопка переформулировать нажата!');

        const text = messageField.value.trim();
        if (!text) {
            await this.confirmModalService.show({
                title: 'Пустое сообщение',
                message: 'Сначала напишите текст, который нужно переформулировать.',
                confirmText: 'Понятно',
                cancelText: '',
                icon: 'ℹ️'
            });
            return;
        }

        const originalContent = button.innerHTML;
        button.innerHTML = '⏳';
        button.disabled = true;

        try {
            console.log('Отправляем запрос в Main-процесс...');
            const result = await this.ipcRenderer.invoke('ai:rewrite-message', { text, reason: 'manual' });
            console.log(' Ответ от нейросети:', result);
            messageField.value = result.suggested;
            this.autoResizeTextarea(messageField);
            messageField.focus();
        } catch (error) {
            console.error('Ошибка при переформулировке:', error);
            globalThis.alert('Ошибка при переформулировке. Проверьте, запущен ли Python-сервис.');
        } finally {
            button.innerHTML = originalContent;
            button.disabled = false;
        }
    }
}

const messageSendController = new MessageSendController();

export { MessageSendController, messageSendController };
