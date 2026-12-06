import pytest
from pydantic import SecretStr, ValidationError

from app.core.config import Settings


@pytest.mark.parametrize("origin", ["*", "https://*.example.com", "https://app.example/path"])
def test_cors_rejects_non_exact_origins(origin: str) -> None:
    with pytest.raises(ValidationError, match="exact HTTP"):
        Settings(cors_origins=[origin])


def test_settings_normalizes_railway_postgres_scheme() -> None:
    config = Settings(database_url=SecretStr("postgresql://user:password@db:5432/app"))
    assert config.sqlalchemy_url().startswith("postgresql+psycopg://")
    assert "password" not in repr(config)
