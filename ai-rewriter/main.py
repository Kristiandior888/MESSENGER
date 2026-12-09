from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from dotenv import load_dotenv

from app.infrastructure.ollama_client import OllamaClient
from app.application.rewrite_usecase import RewriteUseCase

load_dotenv()

app = FastAPI(title="Nexus Corporate Rewriter AI")

_ollama = OllamaClient()
_rewrite_usecase = RewriteUseCase(_ollama)

#вот сюда вроде объект надо вынести

class RewriteRequest(BaseModel):
    text: str
    reason: str = "manual"

@app.post("/rewrite")
async def rewrite_text(req: RewriteRequest):
    try:
        result = await _rewrite_usecase.execute(req.text, req.reason)
        return result
    except Exception as e:
        print(f"❌ ОШИБКА В РАБОТЕ СЕРВИСА: {repr(e)}") # Выведет ошибку в терминал
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/health")
async def health():
    return {"status": "ok"}