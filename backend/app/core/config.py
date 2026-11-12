from functools import lru_cache
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables or .env file."""

    app_name: str = "EduNexus API"
    app_env: str = "development"
    app_version: str = "0.1.0"
    api_v1_prefix: str = "/api/v1"

    database_url: str = (
        "postgresql+psycopg://edunexus:edunexus_dev_password@localhost:5432/edunexus"
    )

    secret_key: str = "change-this-to-a-secure-random-64-char-secret"
    access_token_expire_minutes: int = 120
    refresh_token_expire_days: int = 7

    cors_origins: str = "http://localhost:8081,http://10.0.2.2:8081"

    llm_provider: str = "none"
    llm_api_key: str = ""
    llm_model: str = ""
    elevenlabs_api_key: str = ""
    databricks_host: str = ""
    databricks_token: str = ""
    databricks_warehouse_id: str = ""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> List[str]:
        """Parse comma-separated CORS origins into a clean list."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    """Return cached Settings instance."""
    return Settings()

