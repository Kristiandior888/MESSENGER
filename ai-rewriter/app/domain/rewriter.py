from abc import ABC, abstractmethod

class Rewriter(ABC):
    """
    Порт: интерфейс для переформулировки текста.
    Домен ничего не знает о том, какая нейросеть используется.
    """
    @abstractmethod
    async def rewrite(self, text: str, reason: str) -> str:
        """Возвращает переформулированный текст."""
        pass