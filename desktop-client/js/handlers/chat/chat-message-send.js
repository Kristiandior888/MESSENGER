// js/handlers/chat/chat-message-send.js
import { state } from '../../app.js';
import { addMessage } from '../../utils/messageUtils.js';
import { initGrpc, getCurrentChat } from './chat-core.js';
import { attachedFiles, clearAttachedFiles } from './chat-files.js';
import { showErrorMessage } from './chat-ui.js';
import { showConfirmModal } from '../../utils/confirmModal.js';

// Подключаем Electron IPC напрямую (так как nodeIntegration: true)
const { ipcRenderer } = require('electron');

let isSending = false;
let pendingMessages = new Map();

function autoResizeTextarea(textarea) {
    if (!textarea) return;
    textarea.style.height = 'auto';
    const newHeight = Math.min(textarea.scrollHeight, 200);
    textarea.style.height = newHeight + 'px';
    textarea.style.overflowY = textarea.scrollHeight > 200 ? 'auto' : 'hidden';
}

async function uploadAttachedFilesToServer(service, filesToSend) {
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

function resolveMessageType(text, files) {
    if (!files || files.length === 0) return 'TEXT';

    const hasImage = files.some(f =>
        f.type?.startsWith('image/') ||
        /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(f.name)
    );

    return hasImage ? 'IMAGE' : 'FILE';
}

export async function sendMessage() {
    if (isSending) return;

    const messageField = document.getElementById('message-field');
    if (!messageField) return;

    const text = messageField.value.trim();
    const hasFiles = attachedFiles.length > 0;

    if (!text && !hasFiles) return;

    // 1. ПРОВЕРКА НА СТОП-СЛОВА
    if (text) {
        try {
            const checkResult = await ipcRenderer.invoke('ai:check-message', text);

            if (!checkResult.isClean) {
                const wantRewrite = await showConfirmModal({
                    title: 'Найдены нежелательные слова',
                    message: `В сообщении найдены нежелательные слова: ${checkResult.violations.join(', ')}.\n\nПереформулировать сообщение в корпоративном стиле?`,
                    confirmText: 'Переформулировать',
                    cancelText: 'Отмена',
                    icon: '✍️'
                });

                if (wantRewrite) {
                    messageField.disabled = true;
                    messageField.placeholder = "Нейросеть переформулирует текст, подождите...";

                    const rewriteResult = await ipcRenderer.invoke('ai:rewrite-message', { text, reason: 'on-send' });

                    messageField.value = rewriteResult.suggested;
                    messageField.disabled = false;
                    messageField.placeholder = "Написать сообщение...";
                    autoResizeTextarea(messageField);
                    messageField.focus();
                    return; // Останавливаем отправку!
                }
            }
        } catch (e) {
            console.warn('Ошибка проверки слов:', e);
        }
    }

    // 2. ОТПРАВКА 
    const chatId = getCurrentChat();
    if (!chatId) {
        alert('Сначала выберите чат');
        return;
    }

    isSending = true;
    const filesToSend = [...attachedFiles];
    clearAttachedFiles();
    const tempId = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    pendingMessages.set(tempId, { text, files: filesToSend, chatId });
    addMessage(text, 'sent', true, 'sending', filesToSend, tempId);

    messageField.value = '';
    autoResizeTextarea(messageField);

    try {
        const { service } = await initGrpc();
        let serverFileIds = [];
        if (hasFiles) {
            serverFileIds = await uploadAttachedFilesToServer(service, filesToSend);
        }
        const msgType = resolveMessageType(text, filesToSend);
        const response = await service.sendMessage(chatId, text, msgType, serverFileIds);

        if (response.success && response.message) {
            const realMessageId = response.message.id;
            const tempMessage = document.querySelector(`.message[data-message-id="${tempId}"]`);
            if (tempMessage) tempMessage.remove();

            const existingMessage = document.querySelector(`.message[data-message-id="${realMessageId}"]`);
            if (!existingMessage) {
                addMessage(text, 'sent', true, 'sent', filesToSend, realMessageId);
            } else {
                const statusSpan = existingMessage.querySelector('.message-status');
                if (statusSpan) statusSpan.className = 'message-status sent';
            }
            pendingMessages.delete(tempId);
        } else {
            updateTempMessageStatus(tempId, 'error');
            showErrorMessage('Не удалось отправить сообщение');
            if (!hasFiles) { messageField.value = text; autoResizeTextarea(messageField); }
        }
    } catch (error) {
        console.error('Ошибка отправки:', error);
        updateTempMessageStatus(tempId, 'error');
        showErrorMessage(error.message || 'Не удалось отправить сообщение');
        if (!hasFiles) { messageField.value = text; autoResizeTextarea(messageField); }
    } finally {
        isSending = false;
        setTimeout(() => {
            pendingMessages.forEach((_, id) => {
                const el = document.querySelector(`.message[data-message-id="${id}"]`);
                if (el) el.remove();
                pendingMessages.delete(id);
            });
        }, 5000);
    }
}

function updateTempMessageStatus(tempId, newStatus) {
    const tempMessage = document.querySelector(`.message[data-message-id="${tempId}"]`);
    if (tempMessage) {
        const statusSpan = tempMessage.querySelector('.message-status');
        if (statusSpan) {
            statusSpan.className = `message-status ${newStatus}`;
        }
    }
}

export function setupMessageSending() {
    console.log('🔧 Настройка отправки сообщений');

    const sendBtn = document.getElementById('send-btn');
    const rewriteBtn = document.getElementById('rewrite-btn');
    let messageField = document.getElementById('message-field');

    if (!sendBtn || !messageField) return;

    // Клонируем элементы, чтобы сбросить старые слушатели
    const newSendBtn = sendBtn.cloneNode(true);
    sendBtn.parentNode.replaceChild(newSendBtn, sendBtn);

    const newMessageField = messageField.cloneNode(true);
    messageField.parentNode.replaceChild(newMessageField, messageField);
    messageField = newMessageField;

    messageField.addEventListener('input', function () {
        autoResizeTextarea(this);
    });

    messageField.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    newSendBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        sendMessage();
    });

    // Обработчик кнопки "Переформулировать"
    if (rewriteBtn) {
        const newRewriteBtn = rewriteBtn.cloneNode(true);
        rewriteBtn.parentNode.replaceChild(newRewriteBtn, rewriteBtn);

        newRewriteBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            e.stopPropagation();

            console.log('✨ Кнопка переформулировать нажата!');

            const text = messageField.value.trim();
            if (!text) {
                await showConfirmModal({
                    title: 'Пустое сообщение',
                    message: 'Сначала напишите текст, который нужно переформулировать.',
                    confirmText: 'Понятно',
                    cancelText: '',
                    icon: 'ℹ️'
                });
                return;
            }

            const originalContent = newRewriteBtn.innerHTML;
            newRewriteBtn.innerHTML = '⏳';
            newRewriteBtn.disabled = true;

            try {
                console.log('Отправляем запрос в Main-процесс...');
                const result = await ipcRenderer.invoke('ai:rewrite-message', { text, reason: 'manual' });

                console.log(' Ответ от нейросети:', result);
                messageField.value = result.suggested;
                autoResizeTextarea(messageField);
                messageField.focus();
            } catch (err) {
                console.error('Ошибка при переформулировке:', err);
                alert('Ошибка при переформулировке. Проверьте, запущен ли Python-сервис.');
            } finally {
                newRewriteBtn.innerHTML = originalContent;
                newRewriteBtn.disabled = false;
            }
        });
    } else {
        console.error('Кнопка #rewrite-btn не найдена в DOM!');
    }

    setTimeout(() => autoResizeTextarea(messageField), 0);
    console.log('Отправка сообщений и нейросеть настроены');
}