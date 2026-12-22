// Утилиты для работы с файлами

// Получить иконку для типа файла
function getFileIcon(fileName, fileType) {
    const extension = fileName.split('.').pop().toLowerCase();
    
    // Изображения
    if (fileType.startsWith('image/') || ['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp'].includes(extension)) {
        return { icon: '🖼️', class: 'image' };
    }
    // PDF
    if (fileType === 'application/pdf' || extension === 'pdf') {
        return { icon: '📄', class: 'pdf' };
    }
    // Документы
    if (fileType.includes('document') || ['doc', 'docx', 'txt', 'rtf', 'odt'].includes(extension)) {
        return { icon: '📝', class: 'doc' };
    }
    // Таблицы
    if (['xls', 'xlsx', 'csv'].includes(extension)) {
        return { icon: '📊', class: 'doc' };
    }
    // Презентации
    if (['ppt', 'pptx'].includes(extension)) {
        return { icon: '📽️', class: 'doc' };
    }
    // Архивы
    if (['zip', 'rar', '7z', 'tar', 'gz', 'bz2'].includes(extension)) {
        return { icon: '📦', class: 'archive' };
    }
    // Аудио
    if (fileType.startsWith('audio/') || ['mp3', 'wav', 'ogg', 'flac', 'm4a'].includes(extension)) {
        return { icon: '🎵', class: 'audio' };
    }
    // Видео
    if (fileType.startsWith('video/') || ['mp4', 'avi', 'mkv', 'mov', 'wmv', 'flv'].includes(extension)) {
        return { icon: '🎬', class: 'video' };
    }
    // Исполняемые файлы
    if (['exe', 'msi', 'bat', 'sh', 'app', 'dmg'].includes(extension)) {
        return { icon: '⚙️', class: 'default' };
    }
    // Код
    if (['js', 'py', 'html', 'css', 'cpp', 'c', 'java', 'php', 'json', 'xml'].includes(extension)) {
        return { icon: '💻', class: 'default' };
    }
    // По умолчанию
    return { icon: '📎', class: 'default' };
}

// Форматировать размер файла
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

class FileStorageService {
    constructor({
        storage = globalThis.localStorage,
        document = globalThis.document,
        FileReader: FileReaderClass = globalThis.FileReader
    } = {}) {
        this.storage = storage;
        this.document = document;
        this.FileReader = FileReaderClass;
    }

    save(file) {
        return new Promise((resolve, reject) => {
            const reader = new this.FileReader();

            reader.onload = event => {
                const fileData = {
                    name: file.name,
                    type: file.type,
                    size: file.size,
                    data: event.target.result,
                    lastModified: file.lastModified
                };
                const fileId = Date.now() + '_' + file.name.replace(/[^a-zA-Z0-9]/g, '_');

                try {
                    this.storage.setItem('file_' + fileId, JSON.stringify(fileData));
                    console.log('Файл сохранен с ID:', fileId);
                    resolve(fileId);
                } catch (error) {
                    console.error('Ошибка сохранения файла:', error);
                    reject(error);
                }
            };

            reader.onerror = error => reject(error);
            reader.readAsDataURL(file);
        });
    }

    get(fileId) {
        try {
            const fileData = this.storage.getItem('file_' + fileId);
            return fileData ? JSON.parse(fileData) : null;
        } catch (error) {
            console.error('Ошибка загрузки файла:', error);
            return null;
        }
    }

    download(fileData, fileName) {
        const link = this.document.createElement('a');
        link.href = fileData.data;
        link.download = fileName || fileData.name;
        this.document.body.appendChild(link);
        link.click();
        this.document.body.removeChild(link);
        console.log('Скачивание файла:', fileName || fileData.name);
    }

    remove(fileId) {
        try {
            this.storage.removeItem('file_' + fileId);
            console.log('Файл удален из хранилища:', fileId);
            return true;
        } catch (error) {
            console.error('Ошибка удаления файла:', error);
            return false;
        }
    }
}

const fileStorageService = new FileStorageService();

export { 
    getFileIcon, 
    formatFileSize, 
    FileStorageService,
    fileStorageService
};