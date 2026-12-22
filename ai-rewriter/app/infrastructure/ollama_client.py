# app/infrastructure/ollama_client.py
import httpx
from app.domain.rewriter import Rewriter
from app.config import OllamaConfig


class OllamaClient(Rewriter):
    def __init__(self, config: OllamaConfig):
        self._config = config

    async def rewrite(self, prompt: str, reason: str) -> str:
        async with httpx.AsyncClient() as client:
            try:
                response = await client.post(
                    f"{self._config.url}/api/generate",
                    json={
                        "model": self._config.model,
                        "prompt": prompt,
                        "stream": False,
                        "options": {"temperature": self._config.temperature},
                    },
                    timeout=self._config.timeout,
                )
                response.raise_for_status()
                data = response.json()
                return data.get("response", "")
            except httpx.ConnectError:
                raise RuntimeError(
                    "Нейросеть (Ollama) не запущена. Проверьте сервис."
                )