from app.domain.rewriter import Rewriter


CORPORATE_PROMPT = """Ты — вежливый корпоративный ассистент.
Твоя задача: переписать сообщение в строгом деловом тоне.
КАТЕГОРИЧЕСКИ ЗАПРЕЩЕНО использовать грубые, негативные или оскорбительные слова (например: дурак, дурацкий, тупой, бред, идиот).
Замени их на нейтральные синонимы (например, "неудачный", "некорректный", "неудобный").
Сохрани исходный смысл сообщения.
Верни ТОЛЬКО переписанный текст, без кавычек и пояснений.

Исходный текст: {text}
Переписанный текст:"""

class RewriteUseCase:
    def __init__(self, rewriter: Rewriter):
        self._rewriter = rewriter  # Инъекция зависимости через порт

    async def execute(self, text: str, reason: str = "manual") -> dict:
        if not text.strip():
            return {"original": text, "suggested": text}

        # 1. Формируем промпт (бизнес-логика)
        prompt = CORPORATE_PROMPT.format(text=text)

        # 2. Отдаем в порт (не знаем, что там за ним)
        suggested = await self._rewriter.rewrite(prompt, reason)

        # 3. Чистим результат
        suggested = suggested.strip().strip('"').strip()
        
        return {
            "original": text,
            "suggested": suggested
        }