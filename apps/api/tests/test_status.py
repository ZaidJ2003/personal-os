import pytest
from httpx import ASGITransport, AsyncClient

from app.core.config import Settings
from app.main import create_app


@pytest.mark.anyio
async def test_liveness_and_readiness_are_independent() -> None:
    transport = ASGITransport(app=create_app(Settings(database_url=None)))
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        health = await client.get("/health")
        assert health.status_code == 200
        assert health.json() == {"status": "ok"}
        assert health.headers["cache-control"] == "no-store"

        readiness = await client.get("/ready")
        assert readiness.status_code == 503
        assert readiness.json() == {"status": "unavailable"}
        assert readiness.headers["cache-control"] == "no-store"


@pytest.mark.anyio
async def test_cors_returns_only_the_allowed_origin() -> None:
    origin = "http://127.0.0.1:5173"
    config = Settings(database_url=None, cors_origins=[origin])
    transport = ASGITransport(app=create_app(config))
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        allowed = await client.get("/health", headers={"Origin": origin})
        assert allowed.headers["access-control-allow-origin"] == origin
        response = await client.get("/health", headers={"Origin": "https://other.example"})
        assert "access-control-allow-origin" not in response.headers


@pytest.mark.anyio
async def test_api_contract_is_available_in_local_mode() -> None:
    config = Settings(environment="local", database_url=None)
    transport = ASGITransport(app=create_app(config))
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        assert (await client.get("/docs")).status_code == 200
        contract = (await client.get("/openapi.json")).json()
        assert contract["paths"]["/ready"]["get"]["operationId"] == "getReadiness"
        assert "503" in contract["paths"]["/ready"]["get"]["responses"]


@pytest.mark.anyio
async def test_production_operational_endpoints_without_documentation() -> None:
    config = Settings(environment="production", database_url=None)
    transport = ASGITransport(app=create_app(config))
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        for path in ("/docs", "/redoc", "/openapi.json"):
            assert (await client.get(path)).status_code == 404
        assert (await client.get("/health")).status_code == 200
