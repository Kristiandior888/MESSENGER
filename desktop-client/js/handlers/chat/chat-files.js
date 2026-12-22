import {
    getFileIcon,
    formatFileSize,
    fileStorageService
} from '../../utils/fileUtils.js';
import { escapeHtml } from '../../utils/domUtils.js';

class FileAttachmentController {
    constructor({
        document = globalThis.document,
        alert: showAlert = globalThis.alert.bind(globalThis),
        fileStorageService: fileStorage = fileStorageService,
        getFileIcon: resolveFileIcon = getFileIcon,
        formatFileSize: formatSize = formatFileSize,
        escapeHtml: escape = escapeHtml
    } = {}) {
        this.document = document;
        this.alert = showAlert;
        this.fileStorageService = fileStorage;
        this.getFileIcon = resolveFileIcon;
        this.formatFileSize = formatSize;
        this.escapeHtml = escape;
        this.attachedFiles = [];
        this.isSetup = false;
    }

    updateIndicator(files = this.attachedFiles) {
        const button = this.document.getElementById('attach-btn');
        if (!button) return;

        if (files.length > 0) {
            button.classList.add('has-files');
            button.title = `${files.length} файл(ов) прикреплено`;

            let counter = button.querySelector('.file-counter');
            if (!counter) {
                counter = this.document.createElement('span');
                counter.className = 'file-counter';
                button.appendChild(counter);
            }
            counter.textContent = files.length;
        } else {
            button.classList.remove('has-files');
            button.title = 'Прикрепить файл';

            const counter = button.querySelector('.file-counter');
            if (counter) counter.remove();
        }
    }

    clear() {
        this.attachedFiles.length = 0;
        this.updateIndicator();
    }

    async add(files) {
        for (const file of files) {
            if (file.size > 10 * 1024 * 1024) {
                this.alert(`Файл ${file.name} слишком большой. Максимальный размер — 10 MB`);
                continue;
            }

            const localId = `local_${Date.now()}_${file.name.replace(/[^a-zA-Z0-9]/g, '_')}`;
            this.attachedFiles.push({
                id: localId,
                name: file.name,
                size: file.size,
                type: file.type,
                file
            });

            console.log(`✅ Файл прикреплён (локально): ${file.name}`);
        }

        this.updateIndicator();
    }

    createFileElement(fileData) {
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
                this.alert('Файл не найден в локальном хранилище');
            }
        });

        return fileDiv;
    }

    setup() {
        if (this.isSetup) return;

        const attachBtn = this.document.getElementById('attach-btn');
        const fileUpload = this.document.getElementById('file-upload');
        if (!attachBtn || !fileUpload) return;

        attachBtn.addEventListener('click', () => fileUpload.click());
        fileUpload.addEventListener('change', async event => {
            const files = Array.from(event.target.files);
            await this.add(files);
            fileUpload.value = '';
        });
        this.isSetup = true;
    }
}

const fileAttachmentController = new FileAttachmentController();

export { FileAttachmentController, fileAttachmentController };
