// js/utils/emojiUtils.js

// ============================================================
//  БИБЛИОТЕКА ЭМОДЗИ (сокращённая)
// ============================================================

const emojiLibrary = {
    recent: [],

    smileys: [
        '😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣',
        '😊', '😇', '🙂', '😉', '😍', '🥰', '😘', '😋',
        '😎', '🤩', '🥳', '😏', '😢', '😭', '😡', '🤔',
        '🤭', '🤫', '🙄', '😴', '🤗', '😱'
    ],

    people: [
        '👋', '🤚', '✋', '👌', '✌️', '🤞', '🤟', '🤘',
        '🤙', '👈', '👉', '👆', '👇', '👍', '👎', '✊',
        '👊', '👏', '🙌', '🙏', '💪', '🤝', '👀', '👁️',
        '👅', '👄', '🧠', '🦷', '🦴', '✍️'
    ],

    animals: [
        '🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼',
        '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐔',
        '🐧', '🐦', '🐤', '🐺', '🦄', '🐝', '🦋', '🐢',
        '🐍', '🐙', '🦐', '🦑', '🦖', '🐬'
    ],

    food: [
        '🍎', '🍐', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓',
        '🫐', '🍒', '🍑', '🥭', '🍍', '🥥', '🥝', '🍅',
        '🥑', '🥦', '🥕', '🌽', '🍔', '🍟', '🍕', '🌭',
        '🥪', '🌮', '🍣', '🍩', '🍪', '🎂'
    ],

    symbols: [
        '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍',
        '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖',
        '💘', '💝', '💟', '☮️', '✝️', '☪️', '🕉️', '☸️',
        '✡️', '🔯', '🕎', '☯️', '⭐', '✨'
    ]
};

// ============================================================
//  ОПИСАНИЯ ЭМОДЗИ (краткие, для тултипов)
// ============================================================

const emojiDescriptions = {
    // Смайлики
    '😀': 'Улыбка', '😃': 'Улыбка', '😄': 'Счастливый', '😁': 'Сияет',
    '😆': 'Смех', '😅': 'Нервный смех', '😂': 'Смех до слёз', '🤣': 'Катается',
    '😊': 'Смущение', '😇': 'Ангел', '🙂': 'Улыбка', '😉': 'Подмигивает',
    '😍': 'Влюблён', '🥰': 'Обожает', '😘': 'Поцелуй', '😋': 'Вкусно',
    '😎': 'Крутой', '🤩': 'Восторг', '🥳': 'Праздник', '😏': 'Ухмылка',
    '😢': 'Плачет', '😭': 'Рыдает', '😡': 'Злой', '🤔': 'Думает',
    '🤭': 'Хихикает', '🤫': 'Тише', '🙄': 'Закатывает глаза', '😴': 'Спит',
    '🤗': 'Обнимает', '😱': 'Кричит',

    // Люди
    '👋': 'Привет', '🤚': 'Ладонь', '✋': 'Стоп', '👌': 'Окей',
    '✌️': 'Победа', '🤞': 'Удача', '🤟': 'Люблю', '🤘': 'Рок',
    '🤙': 'Позвони', '👈': 'Влево', '👉': 'Вправо', '👆': 'Вверх',
    '👇': 'Вниз', '👍': 'Класс', '👎': 'Плохо', '✊': 'Кулак',
    '👊': 'Удар', '👏': 'Аплодисменты', '🙌': 'Ура', '🙏': 'Спасибо',
    '💪': 'Сила', '🤝': 'Рукопожатие', '👀': 'Глаза', '👁️': 'Глаз',
    '👅': 'Язык', '👄': 'Губы', '🧠': 'Мозг', '🦷': 'Зуб',
    '🦴': 'Кость', '✍️': 'Пишет',

    // Животные
    '🐶': 'Собака', '🐱': 'Кошка', '🐭': 'Мышь', '🐹': 'Хомяк',
    '🐰': 'Кролик', '🦊': 'Лиса', '🐻': 'Медведь', '🐼': 'Панда',
    '🐨': 'Коала', '🐯': 'Тигр', '🦁': 'Лев', '🐮': 'Корова',
    '🐷': 'Свинья', '🐸': 'Лягушка', '🐵': 'Обезьяна', '🐔': 'Курица',
    '🐧': 'Пингвин', '🐦': 'Птица', '🐤': 'Цыплёнок', '🐺': 'Волк',
    '🦄': 'Единорог', '🐝': 'Пчела', '🦋': 'Бабочка', '🐢': 'Черепаха',
    '🐍': 'Змея', '🐙': 'Осьминог', '🦐': 'Креветка', '🦑': 'Кальмар',
    '🦖': 'Динозавр', '🐬': 'Дельфин',

    // Еда
    '🍎': 'Яблоко', '🍐': 'Груша', '🍊': 'Апельсин', '🍋': 'Лимон',
    '🍌': 'Банан', '🍉': 'Арбуз', '🍇': 'Виноград', '🍓': 'Клубника',
    '🫐': 'Черника', '🍒': 'Вишня', '🍑': 'Персик', '🥭': 'Манго',
    '🍍': 'Ананас', '🥥': 'Кокос', '🥝': 'Киви', '🍅': 'Помидор',
    '🥑': 'Авокадо', '🥦': 'Брокколи', '🥕': 'Морковь', '🌽': 'Кукуруза',
    '🍔': 'Бургер', '🍟': 'Картошка', '🍕': 'Пицца', '🌭': 'Хот-дог',
    '🥪': 'Сэндвич', '🌮': 'Тако', '🍣': 'Суши', '🍩': 'Пончик',
    '🍪': 'Печенье', '🎂': 'Торт',

    // Символы
    '❤️': 'Красное сердце', '🧡': 'Оранжевое сердце', '💛': 'Жёлтое сердце',
    '💚': 'Зелёное сердце', '💙': 'Голубое сердце', '💜': 'Фиолетовое сердце',
    '🖤': 'Чёрное сердце', '🤍': 'Белое сердце', '🤎': 'Коричневое сердце',
    '💔': 'Разбитое сердце', '❣️': 'Восклицание', '💕': 'Два сердца',
    '💞': 'Кружатся', '💓': 'Бьётся', '💗': 'Растёт', '💖': 'Блестит',
    '💘': 'Стрела', '💝': 'С лентой', '💟': 'Сердце-декор',
    '☮️': 'Мир', '✝️': 'Крест', '☪️': 'Полумесяц', '🕉️': 'Ом',
    '☸️': 'Колесо', '✡️': 'Звезда Давида', '🔯': 'Звезда', '🕎': 'Менора',
    '☯️': 'Инь-ян', '⭐': 'Звезда', '✨': 'Искры'
};

// ============================================================
//  НЕДАВНИЕ ЭМОДЗИ
// ============================================================

class EmojiPickerService {
    constructor({
        storage = globalThis.localStorage,
        document = globalThis.document,
        library = emojiLibrary,
        descriptions = emojiDescriptions
    } = {}) {
        this.storage = storage;
        this.document = document;
        this.library = library;
        this.descriptions = descriptions;
    }

    loadRecentEmojis() {
        try {
            const recent = this.storage.getItem('recentEmojis');
            return recent ? JSON.parse(recent) : [];
        } catch (error) {
            console.error('Ошибка загрузки недавних эмодзи:', error);
            return [];
        }
    }

    saveRecentEmoji(emoji) {
        try {
            const recent = this.loadRecentEmojis()
                .filter(item => item !== emoji);
            const updatedRecent = [emoji, ...recent].slice(0, 20);
            this.storage.setItem('recentEmojis', JSON.stringify(updatedRecent));
            this.library.recent = updatedRecent;
        } catch (error) {
            console.error('Ошибка сохранения эмодзи:', error);
        }
    }

    getEmojisByCategory(category) {
        if (category === 'recent') {
            return this.loadRecentEmojis();
        }
        return this.library[category] || [];
    }

    getEmojiDescription(emoji) {
        return this.descriptions[emoji] || 'Эмодзи';
    }

    renderEmojiPanel(container, category = 'smileys') {
        if (!container) return;

        const emojis = this.getEmojisByCategory(category);
        container.innerHTML = '';

        if (emojis.length === 0) {
            const empty = this.document.createElement('div');
            empty.className = 'emoji-empty';
            empty.textContent = category === 'recent' ? 'Нет недавних эмодзи' : 'Нет эмодзи';
            container.appendChild(empty);
            return;
        }

        const fragment = this.document.createDocumentFragment();
        emojis.forEach(emoji => {
            const item = this.document.createElement('button');
            item.type = 'button';
            item.className = 'emoji-item';
            item.textContent = emoji;
            item.dataset.emoji = emoji;

            const description = this.getEmojiDescription(emoji);
            item.title = description;
            item.setAttribute('aria-label', description);
            item.addEventListener('click', () => {
                const field = this.document.getElementById('message-field');
                if (!field) return;

                const start = field.selectionStart;
                const end = field.selectionEnd;
                const value = field.value;
                field.value = value.substring(0, start) + emoji + value.substring(end);
                field.selectionStart = field.selectionEnd = start + emoji.length;
                field.focus();
                this.saveRecentEmoji(emoji);
            });

            fragment.appendChild(item);
        });

        container.appendChild(fragment);
    }
}

const emojiPickerService = new EmojiPickerService();

export {
    emojiLibrary,
    EmojiPickerService,
    emojiPickerService
};