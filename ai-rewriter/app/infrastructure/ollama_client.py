import os
import httpx
from app.domain.rewriter import Rewriter

class OllamaClient(Rewriter):
    def __init__(self):
        self._url = os.getenv("OLLAMA_URL", "http://localhost:11434")
        self._model = os.getenv("OLLAMA_MODEL", "qwen2.5:3b") # это вынести в конфиг и передевать объект класса там в другом

    async def rewrite(self, prompt: str, reason: str) -> str:
        async with httpx.AsyncClient() as client:
            try:
                response = await client.post(
                    f"{self._url}/api/generate",
                    json={
                        "model": self._model,
                        "prompt": prompt,
                        "stream": False,
                        "options": {"temperature": 0.3}
                    },
                    timeout=60.0
                )
                response.raise_for_status()
                data = response.json()
                return data.get("response", "")
            except httpx.ConnectError:
                raise RuntimeError("Нейросеть (Ollama) не запущена. Проверьте сервис.")