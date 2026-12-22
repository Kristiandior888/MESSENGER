import { state } from '../../app.js';
import { grpcServiceProvider } from '../chat/grpc-init.js';
import { chatListService } from '../chat/chat-list.js';
import { escapeHtml } from '../../utils/domUtils.js';
import { getDisplayableAvatarUrl } from '../../utils/avatarUtils.js';
import { notificationService } from '../../utils/notificationUtils.js';

class GroupCreationController {
    constructor({
        state: appState = state,
        chatStore = appState.chatStore,
        document = globalThis.document,
        grpcServiceProvider: grpcProvider = grpcServiceProvider,
        chatListService: chats = chatListService,
        escapeHtml: escape = escapeHtml,
        notificationService: notifications = notificationService,
        chatUIController = null
    } = {}) {
        this.state = appState;
        this.chatStore = chatStore;
        this.document = document;
        this.grpcServiceProvider = grpcProvider;
        this.chatListService = chats;
        this.escapeHtml = escape;
        this.notificationService = notifications;
        this.chatUIController = chatUIController;
        this.selectedContacts = [];
        this.allContacts = [];
    }

    setChatUIController(chatUIController) {
        this.chatUIController = chatUIController;
    }

    show() {
        console.log('🔨 showCreateGroupModal вызвана');

        const existingModal = this.document.getElementById('create-group-modal');
        if (existingModal) existingModal.remove();

        const modal = this.createModalElement();
        this.document.body.appendChild(modal);
        console.log('✅ Модальное окно добавлено в DOM');
        return this.setupModalHandlers(modal);
    }

    createModalElement() {
        const overlay = this.document.createElement('div');
        overlay.className = 'modal-overlay';
        overlay.id = 'create-group-modal';

        const container = this.document.createElement('div');
        container.className = 'modal-container';

        const header = this.document.createElement('div');
        header.className = 'modal-header';
        const title = this.document.createElement('h3');
        title.textContent = 'Создать новую группу';
        const closeBtn = this.document.createElement('button');
        closeBtn.className = 'modal-close';
        closeBtn.id = 'close-group-modal';
        closeBtn.textContent = '✕';
        header.appendChild(title);
        header.appendChild(closeBtn);

        const body = this.document.createElement('div');
        body.className = 'modal-body';
        const nameGroup = this.document.createElement('div');
        nameGroup.className = 'form-group';
        const nameLabel = this.document.createElement('label');
        nameLabel.setAttribute('for', 'group-name');
        nameLabel.textContent = 'Название группы';
        const nameInput = this.document.createElement('input');
        nameInput.type = 'text';
        nameInput.id = 'group-name';
        nameInput.className = 'form-input';
        nameInput.placeholder = 'Например: Отдел разработки';
        nameInput.autocomplete = 'off';
        nameGroup.appendChild(nameLabel);
        nameGroup.appendChild(nameInput);

        const participantsGroup = this.document.createElement('div');
        participantsGroup.className = 'form-group';
        const participantsLabel = this.document.createElement('label');
        participantsLabel.textContent = 'Выберите участников (минимум 1)';
        const searchDiv = this.document.createElement('div');
        searchDiv.className = 'search-contacts';
        const searchInput = this.document.createElement('input');
        searchInput.type = 'text';
        searchInput.id = 'contact-search';
        searchInput.className = 'form-input';
        searchInput.placeholder = 'Поиск по имени или email...';
        searchDiv.appendChild(searchInput);

        const contactsList = this.document.createElement('div');
        contactsList.id = 'contacts-list';
        contactsList.className = 'contacts-list';
        contactsList.innerHTML = '<div class="no-contacts">Загрузка контактов...</div>';

        const selectedDiv = this.document.createElement('div');
        selectedDiv.className = 'selected-contacts';
        selectedDiv.id = 'selected-contacts';
        const selectedTitle = this.document.createElement('div');
        selectedTitle.className = 'selected-title';
        selectedTitle.innerHTML = 'Выбрано: <span id="selected-count">0</span>';
        const selectedTags = this.document.createElement('div');
        selectedTags.id = 'selected-tags';
        selectedTags.className = 'selected-tags';
        selectedTags.innerHTML = '<span class="selected-empty">Никто не выбран</span>';
        selectedDiv.appendChild(selectedTitle);
        selectedDiv.appendChild(selectedTags);

        participantsGroup.appendChild(participantsLabel);
        participantsGroup.appendChild(searchDiv);
        participantsGroup.appendChild(contactsList);
        participantsGroup.appendChild(selectedDiv);
        body.appendChild(nameGroup);
        body.appendChild(participantsGroup);

        const footer = this.document.createElement('div');
        footer.className = 'modal-footer';
        const cancelBtn = this.document.createElement('button');
        cancelBtn.className = 'btn-secondary';
        cancelBtn.id = 'cancel-group';
        cancelBtn.textContent = 'Отмена';
        const createBtn = this.document.createElement('button');
        createBtn.className = 'btn-primary';
        createBtn.id = 'create-group-submit';
        createBtn.textContent = 'Создать группу';
        createBtn.disabled = true;
        footer.appendChild(cancelBtn);
        footer.appendChild(createBtn);

        container.appendChild(header);
        container.appendChild(body);
        container.appendChild(footer);
        overlay.appendChild(container);
        return overlay;
    }

    async setupModalHandlers(modal) {
        console.log('🔧 setupGroupModalHandlers вызвана');

        if (!modal) {
            console.error('❌ Модальное окно не передано');
            return;
        }

        const closeBtn = this.document.getElementById('close-group-modal');
        const cancelBtn = this.document.getElementById('cancel-group');
        const createBtn = this.document.getElementById('create-group-submit');
        const groupNameInput = this.document.getElementById('group-name');
        const contactsList = this.document.getElementById('contacts-list');
        const contactSearch = this.document.getElementById('contact-search');
        const selectedTags = this.document.getElementById('selected-tags');
        const selectedCount = this.document.getElementById('selected-count');

        if (!createBtn || !contactsList) {
            console.error('❌ Ключевые элементы модалки не найдены');
            return;
        }

        this.selectedContacts = [];
        this.allContacts = [];
        this.loadContactsForGroup(contactsList);

        if (contactSearch) {
            contactSearch.addEventListener('input', event => {
                this.filterContactsForGroup(event.target.value.toLowerCase(), contactsList);
            });
        }

        const closeModal = () => {
            console.log('🔚 Закрытие модального окна');
            if (modal.parentNode) modal.remove();
        };

        if (closeBtn) closeBtn.addEventListener('click', closeModal);
        if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
        modal.addEventListener('click', event => {
            if (event.target === modal) closeModal();
        });

        const validateForm = () => {
            const nameValid = groupNameInput && groupNameInput.value.trim().length >= 3;
            const contactsValid = this.selectedContacts.length >= 1;
            createBtn.disabled = !(nameValid && contactsValid);
        };

        if (groupNameInput) {
            groupNameInput.addEventListener('input', validateForm);
        }

        createBtn.addEventListener('click', async () => {
            await this.createGroup(groupNameInput, createBtn, closeModal);
        });

        await this.updateSelectedTagsUI(selectedTags, selectedCount, validateForm);
        console.log('✅ setupGroupModalHandlers завершена');
    }

    async createGroup(groupNameInput, createBtn, closeModal) {
        const groupName = groupNameInput ? groupNameInput.value.trim() : '';
        if (!groupName || this.selectedContacts.length === 0) return;

        createBtn.disabled = true;
        createBtn.textContent = 'Создание...';

        try {
            const { service } = await this.grpcServiceProvider.getService();
            console.log('📤 Создание группы:', {
                name: groupName,
                participants: this.selectedContacts
            });

            const response = await service.createChat('GROUP', groupName, this.selectedContacts);
            console.log('📨 Ответ сервера:', response);

            if (!response || !response.chat) {
                throw new Error(response?.error || 'Не удалось создать группу');
            }

            await this.chatListService.loadFromServer();
            if (response.chat.id) {
                this.chatStore.setCurrentChat(response.chat.id);
            }

            closeModal();
            if (!this.chatUIController) {
                throw new Error('ChatUIController не настроен для GroupCreationController');
            }
            await this.chatUIController.updateChatAreaUI();
            console.log('✅ Группа успешно создана:', response.chat);
        } catch (error) {
            console.error('❌ Ошибка создания группы:', error);
            this.notificationService.showErrorToast('Не удалось создать группу: ' + error.message);
            createBtn.disabled = false;
            createBtn.textContent = 'Создать группу';
        }
    }

    async updateSelectedTagsUI(selectedTags, selectedCount, validateForm) {
        if (!selectedTags || !selectedCount) return;

        selectedCount.textContent = this.selectedContacts.length;
        selectedTags.innerHTML = '';

        if (this.selectedContacts.length === 0) {
            selectedTags.innerHTML = '<span class="selected-empty">Никто не выбран</span>';
            return;
        }

        for (const contactId of this.selectedContacts) {
            const contact = this.allContacts.find(item => item.id === contactId);
            if (contact) {
                selectedTags.appendChild(
                    this.createContactTag(contact, contactId, () =>
                        this.updateSelectedTagsUI(selectedTags, selectedCount, validateForm), validateForm)
                );
            }
        }
    }

    createContactTag(user, contactId, onUpdate, onValidate) {
        const tag = this.document.createElement('span');
        tag.className = 'selected-tag';
        const displayName = user.name || user.email?.split('@')[0] || 'Пользователь';
        tag.innerHTML = `
            ${this.escapeHtml(displayName)}
            <button class="selected-tag-remove" data-contact-id="${contactId}" title="Удалить">✕</button>
        `;

        const removeBtn = tag.querySelector('.selected-tag-remove');
        removeBtn.addEventListener('click', event => {
            event.stopPropagation();
            this.selectedContacts = this.selectedContacts.filter(id => id !== contactId);
            onUpdate();

            const contactsList = this.document.getElementById('contacts-list');
            if (contactsList && this.allContacts.length > 0) {
                this.renderContacts(this.allContacts, contactsList);
            }
            if (onValidate) onValidate();
        });
        return tag;
    }

    renderContacts(contactsToRender, container) {
        if (!container) return;
        container.innerHTML = '';

        if (!contactsToRender || contactsToRender.length === 0) {
            container.innerHTML = '<div class="no-contacts">Нет контактов для добавления</div>';
            return;
        }

        contactsToRender.forEach(contact => {
            const isSelected = this.selectedContacts.includes(contact.id);
            const contactItem = this.document.createElement('div');
            contactItem.className = `contact-item ${isSelected ? 'selected' : ''}`;
            contactItem.setAttribute('data-contact-id', contact.id);
            const displayName = contact.name || contact.email?.split('@')[0] || 'Пользователь';

            contactItem.innerHTML = `
                <div class="contact-card">
                    <div class="contact-avatar-circle">👤</div>
                    <div class="contact-card-info">
                        <div class="contact-card-name">${this.escapeHtml(displayName)}</div>
                        <div class="contact-card-email">${this.escapeHtml(contact.email || '')}</div>
                    </div>
                    <div class="contact-card-check">${isSelected ? '✓' : ''}</div>
                </div>
            `;

            const avatarUrl = getDisplayableAvatarUrl(contact.avatar_url);
            if (avatarUrl) {
                const avatar = this.document.createElement('img');
                avatar.src = avatarUrl;
                avatar.alt = 'avatar';
                avatar.addEventListener('error', () => {
                    avatar.remove();
                }, { once: true });
                contactItem.querySelector('.contact-avatar-circle').appendChild(avatar);
            }

            contactItem.addEventListener('click', () => {
                if (this.selectedContacts.includes(contact.id)) {
                    this.selectedContacts = this.selectedContacts.filter(id => id !== contact.id);
                } else {
                    this.selectedContacts.push(contact.id);
                }

                this.renderContacts(contactsToRender, container);
                this.updateSelectedTagsFromDocument();
            });

            container.appendChild(contactItem);
        });
    }

    async updateSelectedTagsFromDocument() {
        const selectedTags = this.document.getElementById('selected-tags');
        const selectedCount = this.document.getElementById('selected-count');
        if (!selectedTags || !selectedCount) return;

        const groupNameInput = this.document.getElementById('group-name');
        const createBtn = this.document.getElementById('create-group-submit');
        const validateForm = () => {
            if (!groupNameInput || !createBtn) return;
            const nameValid = groupNameInput.value.trim().length >= 3;
            createBtn.disabled = !(nameValid && this.selectedContacts.length >= 1);
        };

        await this.updateSelectedTagsUI(selectedTags, selectedCount, validateForm);
        validateForm();
    }

    async loadContactsForGroup(container) {
        try {
            console.log('📥 Загрузка контактов...');
            const { service } = await this.grpcServiceProvider.getService();
            const usersResponse = await service.getUsers('');
            const allUsers = usersResponse.users || [];
            this.allContacts = allUsers.filter(user => user.id !== this.state.currentUser?.id);
            console.log(`📋 Загружено ${this.allContacts.length} контактов для выбора`);
            this.renderContacts(this.allContacts, container);
        } catch (error) {
            console.error('❌ Ошибка загрузки контактов:', error);
            if (container) {
                container.innerHTML = '<div class="no-contacts">Ошибка загрузки контактов</div>';
            }
        }
    }

    filterContactsForGroup(query, container) {
        if (!query) {
            this.renderContacts(this.allContacts, container);
            return;
        }

        const filtered = this.allContacts.filter(user =>
            user.name?.toLowerCase().includes(query) ||
            user.email?.toLowerCase().includes(query)
        );
        this.renderContacts(filtered, container);
    }
}

const groupCreationController = new GroupCreationController();

export { GroupCreationController, groupCreationController };
