# main.py
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

from app.di import Container


class RewriteRequest(BaseModel):
    text: str
    reason: str = "manual"


def create_app(container: Container | None = None) -> FastAPI:
    app = FastAPI(title="Nexus Corporate Rewriter AI")
    container = container or Container()  # DI: контейнер можно подменить в тестах

    @app.post("/rewrite")
    async def rewrite_text(req: RewriteRequest):
        try:
            result = await container.rewrite_usecase.execute(req.text, req.reason)
            return result
        except Exception as e:
            print(f"ОШИБКА В РАБОТЕ СЕРВИСА: {repr(e)}")
            raise HTTPException(status_code=500, detail=str(e))

    @app.get("/health")
    async def health():
        return {"status": "ok"}

    return app


app = create_app()