from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=(".env", "backend/.env"), extra="ignore")

    app_env: str = Field(default="dev", alias="APP_ENV")
    runs_dir: str = Field(default="backend/storage/runs", alias="RUNS_DIR")
    default_retry_limit: int = Field(default=5, alias="DEFAULT_RETRY_LIMIT")
    app_base_url: str = Field(default="http://localhost:8000", alias="APP_BASE_URL")
    frontend_base_url: str = Field(default="http://localhost:5173", alias="FRONTEND_BASE_URL")
    github_client_id: str = Field(default="", alias="GITHUB_CLIENT_ID")
    github_client_secret: str = Field(default="", alias="GITHUB_CLIENT_SECRET")
    github_oauth_scope: str = Field(default="repo read:user", alias="GITHUB_OAUTH_SCOPE")

settings = Settings()
