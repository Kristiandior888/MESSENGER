import {
    getFileIcon,
    formatFileSize,
    fileStorageService as defaultFileStorageService
} from './fileUtils.js';
import { escapeHtml } from './domUtils.js';

class MessageRenderer {
    constructor({
        document = globalThis.document,
        alert: showAlert = message => globalThis.alert(message),
        fileStorageService = defaultFileStorageService,
        getFileIcon: resolveFileIcon = getFileIcon,
        formatFileSize: formatSize = formatFileSize,
        escapeHtml: escape = escapeHtml
    } = {}) {
        this.document = document;
        this.alert = showAlert;
        this.fileStorageService = fileStorageService;
        this.getFileIcon = resolveFileIcon;
        this.formatFileSize = formatSize;
        this.escapeHtml = escape;
    }

    isMessageExists(messageId) {
        return this.document.querySelector(
            `.message[data-message-id="${messageId}"]`
        ) !== null;
    }

    generateMessageId() {
        return 'msg_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    addMessage(text, type, saveToStorage = false, status = 'sent', files = null, customMessageId = null) {
        console.log('📝 addMessage вызвана:', text, type, 'статус:', status, 'файлы:', files);

        const time = new Date().toLocaleTimeString('ru-RU', {
            hour: '2-digit',
            minute: '2-digit'
        });
        const messageId = customMessageId || this.generateMessageId();

        if (this.isMessageExists(messageId)) {
            console.log('⚠️ Сообщение с ID', messageId, 'уже существует, пропускаем');
            return messageId;
        }

        const messagesDiv = this.document.getElementById('messages');
        if (!messagesDiv) {
            console.error('❌ messagesDiv не найден!');
            return messageId;
        }

        console.log('🆕 Создаем элемент сообщения');
        const messageDiv = this.document.createElement('div');
        messageDiv.className = `message ${type}`;
        messageDiv.dataset.messageId = messageId;

        if (text) {
            const textDiv = this.document.createElement('div');
            textDiv.className = 'text';
            textDiv.innerHTML = processEmojiText(text);
            messageDiv.appendChild(textDiv);
        }

        if (files && files.length > 0) {
            const filesContainer = this.document.createElement('div');
            filesContainer.className = 'message-files';

            files.forEach(fileData => {
                const fileDiv = this.document.createElement('div');
                fileDiv.className = 'message-file';
                fileDiv.setAttribute('data-file-id', fileData.id);

                const fileIcon = this.getFileIcon(fileData.name, fileData.type);
                fileDiv.innerHTML = `
                    <span class="file-icon ${fileIcon.class}">${fileIcon.icon}</span>
                    <div class="file-info">
                        <div class="file-name">${this.escapeHtml(fileData.name)}</div>
                        <div class="file-size">${this.formatFileSize(fileData.size)}</div>
                    </div>
                    <span class="download-hint">⬇️</span>
                `;

                fileDiv.addEventListener('click', () => {
                    const savedFile = this.fileStorageService.get(fileData.id);
                    if (savedFile) {
                        this.fileStorageService.download(savedFile, fileData.name);
                    } else {
                        this.alert('Файл не найден в хранилище');
                    }
                });

                filesContainer.appendChild(fileDiv);
            });

            messageDiv.appendChild(filesContainer);
        }

        const metaDiv = this.document.createElement('div');
        metaDiv.className = 'message-meta';
        const timeSpan = this.document.createElement('span');
        timeSpan.className = 'time';
        timeSpan.textContent = time;

        if (type === 'sent') {
            const statusSpan = this.document.createElement('span');
            statusSpan.className = `message-status ${status}`;
            metaDiv.appendChild(timeSpan);
            metaDiv.appendChild(statusSpan);
        } else {
            metaDiv.appendChild(timeSpan);
        }

        messageDiv.appendChild(metaDiv);
        messagesDiv.appendChild(messageDiv);
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
        console.log('✅ Сообщение добавлено в DOM с ID:', messageId);
        return messageId;
    }
}

function processEmojiText(text) {
    if (!text) return text;

    const emojiRegex = /[\u{1F300}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu;
    const parts = text.split(emojiRegex);
    const matches = text.match(emojiRegex) || [];

    if (matches.length === 0) return escapeHtml(text);

    let result = '';
    for (let index = 0; index < matches.length; index++) {
        result += escapeHtml(parts[index]);
        result += `<span class="emoji-char">${matches[index]}</span>`;
    }
    result += escapeHtml(parts[parts.length - 1]);
    return result;
}

const messageRenderer = new MessageRenderer();

export {
    processEmojiText,
    MessageRenderer,
    messageRenderer
};
