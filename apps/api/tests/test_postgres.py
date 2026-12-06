import os
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from httpx import ASGITransport, AsyncClient
from pydantic import SecretStr
from sqlalchemy import text

from app.core.config import Settings
from app.core.database import make_engine
from app.main import create_app


@pytest.mark.integration
@pytest.mark.anyio
async def test_postgres_migration_round_trip_and_readiness(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    url = os.environ.get("PERSONAL_OS_TEST_DATABASE_URL")
    if not url:
        pytest.skip("Set PERSONAL_OS_TEST_DATABASE_URL to a disposable PostgreSQL database")

    settings = Settings(database_url=SecretStr(url))
    # Importing Alembic's environment independently loads settings.
    monkeypatch.setenv("PERSONAL_OS_DATABASE_URL", url)
    alembic = Config(str(Path(__file__).resolve().parents[1] / "alembic.ini"))
    engine = make_engine(settings)
    try:
        with engine.connect() as connection:
            database = connection.execute(text("SELECT current_database()")).scalar_one()
            assert isinstance(database, str) and database.endswith("_test"), (
                "Migration tests require a disposable database with a name ending in _test"
            )
        command.upgrade(alembic, "head")
        command.check(alembic)
        with engine.connect() as connection:
            assert connection.execute(text("SELECT version_num FROM alembic_version")).scalar_one()
        api = create_app(settings)
        transport = ASGITransport(app=api)
        async with (
            api.router.lifespan_context(api),
            AsyncClient(transport=transport, base_url="http://test") as client,
        ):
            response = await client.get("/ready")
            assert response.status_code == 200
            assert response.json() == {"status": "ready"}
        command.downgrade(alembic, "base")
        with engine.connect() as connection:
            count = connection.execute(text("SELECT count(*) FROM alembic_version")).scalar_one()
            assert count == 0
        command.upgrade(alembic, "head")
    finally:
        engine.dispose()
