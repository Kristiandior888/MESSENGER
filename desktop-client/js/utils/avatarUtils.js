// Работа с аватарками

class AvatarService {
    constructor({
        storage = globalThis.localStorage,
        document = globalThis.document,
        FileReader: FileReaderClass = globalThis.FileReader
    } = {}) {
        this.storage = storage;
        this.document = document;
        this.FileReader = FileReaderClass;
    }

    save(imageData) {
        try {
            this.storage.setItem('userAvatar', imageData);
            console.log('Аватар сохранен в localStorage');
            return true;
        } catch (error) {
            console.error('Ошибка сохранения аватара:', error);
            return false;
        }
    }

    load() {
        try {
            const avatar = this.storage.getItem('userAvatar');
            return avatar || null;
        } catch (error) {
            console.error('Ошибка загрузки аватара:', error);
            return null;
        }
    }

    updateAll(imageData) {
        const chatAvatar = this.document.querySelector('.avatar');
        if (chatAvatar) chatAvatar.src = imageData;

        const profileAvatar = this.document.getElementById('profile-avatar');
        if (profileAvatar) profileAvatar.src = imageData;
    }

    fileToDataURL(file) {
        return new Promise((resolve, reject) => {
            const reader = new this.FileReader();
            reader.onload = event => resolve(event.target.result);
            reader.onerror = event => reject(event);
            reader.readAsDataURL(file);
        });
    }
}

const avatarService = new AvatarService();

function getDisplayableAvatarUrl(value) {
    if (typeof value !== 'string') return null;

    const url = value.trim();
    if (/^https?:\/\/[^\s"'<>]+$/i.test(url)) return url;
    if (/^data:image\/(?:png|jpe?g|gif|webp);base64,/i.test(url)) return url;
    if (/^(?!\/)(?!.*(?:^|\/)\.\.(?:\/|$))[\w./-]+\.(?:png|jpe?g|gif|webp|svg)(?:[?#][\w./%+-]*)?$/i.test(url)) {
        return url;
    }

    return null;
}

export {
    getDisplayableAvatarUrl,
    AvatarService,
    avatarService
};