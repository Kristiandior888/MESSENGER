class NotificationService {
    constructor({
        document = globalThis.document,
        setTimeout: schedule = globalThis.setTimeout.bind(globalThis)
    } = {}) {
        this.document = document;
        this.setTimeout = schedule;
    }

    showNotification(message, type = 'info') {
        const notification = this.document.createElement('div');
        notification.className = 'settings-notification';
        notification.textContent = message;
        this.document.body.appendChild(notification);

        this.setTimeout(() => notification.classList.add('show'), 10);
        this.setTimeout(() => {
            notification.classList.remove('show');
            this.setTimeout(() => notification.remove(), 300);
        }, 2000);
    }

    showErrorToast(message) {
        let toast = this.document.querySelector('.error-toast');
        if (!toast) {
            toast = this.document.createElement('div');
            toast.className = 'error-toast';
            this.document.body.appendChild(toast);
        }

        toast.textContent = message;
        toast.style.display = 'block';
        this.setTimeout(() => {
            toast.style.display = 'none';
        }, 3000);
    }
}

const notificationService = new NotificationService();

export {
    NotificationService,
    notificationService
};
