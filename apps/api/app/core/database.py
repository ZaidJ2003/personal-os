from typing import Annotated, cast

from fastapi import Depends, HTTPException, Request
from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import DeclarativeBase
from sqlalchemy.pool import NullPool

from app.core.config import Settings


class Base(DeclarativeBase):
    pass


def make_engine(settings: Settings) -> Engine:
    url = settings.sqlalchemy_url()
    connection_options = {"connect_timeout": 3, "options": "-c statement_timeout=3000"}
    if not settings.database_pooling:
        return create_engine(
            url, poolclass=NullPool, connect_args=connection_options, hide_parameters=True
        )
    return create_engine(
        url,
        pool_pre_ping=True,
        pool_size=3,
        max_overflow=2,
        pool_timeout=3,
        connect_args=connection_options,
        hide_parameters=True,
    )


def get_engine(request: Request) -> Engine:
    engine = cast(Engine | None, request.app.state.engine)
    if engine is None:
        raise HTTPException(503, "Database is unavailable")
    return engine


Database = Annotated[Engine, Depends(get_engine)]
