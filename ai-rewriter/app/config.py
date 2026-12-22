# app/config.py
import os
from dataclasses import dataclass
from dotenv import load_dotenv

load_dotenv()


@dataclass(frozen=True)
class OllamaConfig:
    """Конфигурация подключения к Ollama."""
    url: str
    model: str
    temperature: float = 0.3
    timeout: float = 60.0

    @classmethod
    def from_env(cls) -> "OllamaConfig":
        return cls(
            url=os.getenv("OLLAMA_URL", "http://localhost:11434"),
            model=os.getenv("OLLAMA_MODEL", "qwen2.5:3b"),
            temperature=float(os.getenv("OLLAMA_TEMPERATURE", "0.3")),
            timeout=float(os.getenv("OLLAMA_TIMEOUT", "60.0")),
        )