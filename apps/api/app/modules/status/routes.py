import logging
from typing import Literal

from fastapi import APIRouter, Response, status
from pydantic import BaseModel
from sqlalchemy import Engine, text
from sqlalchemy.exc import SQLAlchemyError

logger = logging.getLogger("personal_os.readiness")


class HealthResponse(BaseModel):
    status: Literal["ok"] = "ok"


class ReadyResponse(BaseModel):
    status: Literal["ready", "unavailable"]


def status_router(engine: Engine | None) -> APIRouter:
    router = APIRouter(tags=["status"])

    @router.get("/health", operation_id="getHealth")
    def health(response: Response) -> HealthResponse:
        response.headers["Cache-Control"] = "no-store"
        return HealthResponse()

    @router.get(
        "/ready",
        operation_id="getReadiness",
        responses={503: {"model": ReadyResponse, "description": "Database unavailable"}},
    )
    def readiness(response: Response) -> ReadyResponse:
        response.headers["Cache-Control"] = "no-store"
        if engine is not None:
            try:
                with engine.connect() as connection:
                    connection.execute(text("SELECT 1"))
                return ReadyResponse(status="ready")
            except SQLAlchemyError:
                logger.warning('{"event":"database_readiness_failed"}')

        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
        return ReadyResponse(status="unavailable")

    return router
