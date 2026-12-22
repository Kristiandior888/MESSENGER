# app/di.py
from app.config import OllamaConfig
from app.infrastructure.ollama_client import OllamaClient
from app.application.rewrite_usecase import RewriteUseCase


class Container:
    """Простой DI-контейнер: собирает зависимости приложения."""

    def __init__(self, config: OllamaConfig | None = None):
        self.config = config or OllamaConfig.from_env()
        self._ollama_client = OllamaClient(self.config)
        self._rewrite_usecase = RewriteUseCase(self._ollama_client)

    @property
    def rewrite_usecase(self) -> RewriteUseCase:
        return self._rewrite_usecase