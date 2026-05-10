import os
from dataclasses import dataclass


@dataclass
class Settings:
    app_name: str = os.getenv("APP_NAME", "GuardianEye AI Backend")
    secret_key: str = os.getenv("SECRET_KEY", "dev-secret-key-change-me")
    algorithm: str = "HS256"
    access_token_expire_minutes: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))
    database_url: str = os.getenv("DATABASE_URL", "sqlite:///./guardianeye.db")
    cors_origins: str = os.getenv("CORS_ORIGINS", "*")
    dev_mode: bool = os.getenv("DEV_MODE", "true").lower() == "true"

settings = Settings()
