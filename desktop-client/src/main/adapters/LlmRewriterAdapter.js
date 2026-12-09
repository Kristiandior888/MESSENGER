const { TextRewriterPort } = require('../../domain/ports/TextRewriterPort.js');

class LlmRewriterAdapter extends TextRewriterPort {
    constructor(baseUrl = 'http://127.0.0.1:8000') {
        super();
        this.baseUrl = baseUrl;
    }

    async rewrite(text, reason) {
        console.log(`🤖 [LLM] Отправляем текст на Python-сервис (${reason})...`);
        
        try {
            const response = await fetch(`${this.baseUrl}/rewrite`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ text, reason })
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.detail || 'Ошибка сервера нейросети');
            }

            const data = await response.json();
            console.log('✅ [LLM] Ответ получен:', data);
            return data;
            
        } catch (error) {
            console.error('❌ [LLM] Ошибка связи:', error);
            throw new Error('Не удалось связаться с локальной нейросетью. Проверьте, запущен ли Python-сервис.');
        }
    }
}
module.exports = { LlmRewriterAdapter };