import logging
from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.base import RequestResponseEndpoint

from app.core.config import Settings
from app.core.database import make_engine
from app.core.security import ClerkVerifier
from app.modules.status.routes import status_router
from app.modules.tasks.routes import router as tasks_router
from app.modules.voice.routes import router as voice_router

logger = logging.getLogger("personal_os.application")


def create_app(settings: Settings | None = None) -> FastAPI:
    config = settings if settings is not None else Settings()
    engine = make_engine(config) if config.database_url is not None else None

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncGenerator[None]:
        logger.info('{"event":"personal_os_api_started","environment":"%s"}', config.environment)
        try:
            yield
        finally:
            if engine is not None:
                engine.dispose()

    api = FastAPI(
        title="Personal OS API",
        description="Operational endpoints and an authenticated personal workspace.",
        version="0.2.0",
        lifespan=lifespan,
        docs_url="/docs" if config.environment != "production" else None,
        redoc_url="/redoc" if config.environment != "production" else None,
        openapi_url="/openapi.json" if config.environment != "production" else None,
    )

    @api.middleware("http")
    async def prevent_private_caching(
        request: Request, call_next: RequestResponseEndpoint
    ) -> Response:
        response = await call_next(request)
        if request.url.path.startswith(("/tasks", "/voice/")):
            response.headers["Cache-Control"] = "no-store"
        return response

    api.add_middleware(
        CORSMiddleware,
        allow_origins=config.cors_origins,
        allow_methods=["GET", "POST", "PATCH"],
        allow_headers=["Authorization", "Content-Type"],
    )
    api.state.engine = engine
    api.state.settings = config
    api.state.clerk = ClerkVerifier(config)
    api.include_router(status_router(engine))
    api.include_router(tasks_router)
    api.include_router(voice_router)
    return api
