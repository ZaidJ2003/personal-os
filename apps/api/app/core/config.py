from typing import Literal
from urllib.parse import urlsplit

from pydantic import PostgresDsn, SecretStr, TypeAdapter, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="PERSONAL_OS_",
        env_file=".env",
        extra="ignore",
        hide_input_in_errors=True,
        env_ignore_empty=True,
    )

    environment: Literal["local", "preview", "production"] = "local"
    database_url: SecretStr | None = None
    database_pooling: bool = True
    cors_origins: list[str] = []
    clerk_issuer: str | None = None
    clerk_audience: str | None = None
    clerk_jwt_key: str | None = None
    clerk_allowed_subjects: list[str] = []
    openai_api_key: SecretStr | None = None
    voice_monthly_clips: int = 120

    @field_validator("clerk_issuer")
    @classmethod
    def validate_issuer(cls, value: str | None) -> str | None:
        if value is not None:
            parts = urlsplit(value)
            if (
                parts.scheme != "https"
                or not parts.hostname
                or parts.username is not None
                or value != f"https://{parts.netloc}"
            ):
                raise ValueError("Clerk issuer must be an exact HTTPS origin")
        return value

    @field_validator("voice_monthly_clips")
    @classmethod
    def validate_quota(cls, value: int) -> int:
        if not 1 <= value <= 10000:
            raise ValueError("Monthly clip limit must be between 1 and 10000")
        return value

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
