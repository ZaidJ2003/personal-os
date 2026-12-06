from typing import Literal
from urllib.parse import urlsplit

from pydantic import PostgresDsn, SecretStr, TypeAdapter, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="PERSONAL_OS_", env_file=".env", extra="ignore", hide_input_in_errors=True
    )

    environment: Literal["local", "preview", "production"] = "local"
    database_url: SecretStr | None = None
    cors_origins: list[str] = []

    @field_validator("database_url")
    @classmethod
    def validate_database_url(cls, value: SecretStr | None) -> SecretStr | None:
        if value is not None:
            url = value.get_secret_value()
            if not url.startswith(("postgresql://", "postgres://", "postgresql+psycopg://")):
                raise ValueError("Use a PostgreSQL URL with the psycopg driver")
            if not TypeAdapter(PostgresDsn).validate_python(url).path:
                raise ValueError("The PostgreSQL URL must name a database")
        return value

    @field_validator("cors_origins")
    @classmethod
    def validate_origins(cls, origins: list[str]) -> list[str]:
        for origin in origins:
            parts = urlsplit(origin)
            if (
                parts.scheme not in ("http", "https")
                or not parts.hostname
                or origin != f"{parts.scheme}://{parts.netloc}"
                or parts.username is not None
                or "*" in parts.netloc
                or parts.port == 0
            ):
                raise ValueError("CORS origins must be exact HTTP(S) origins")
        return origins

    def sqlalchemy_url(self) -> str:
        if self.database_url is None:
            raise RuntimeError("PERSONAL_OS_DATABASE_URL is required for database operations")
        url = self.database_url.get_secret_value()
        return "postgresql+psycopg://" + url.split("://", 1)[1]
