from pydantic import AnyHttpUrl, Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class NatsSettings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="NATS_", extra="ignore")

    url: str | None = None
    stream: str = Field(default="SALDA_PAYMENTS", min_length=3)


class StorageSettings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="S3_", extra="ignore")

    bucket: str = Field(default="salda-artifacts", min_length=3)
    region: str = "us-east-1"
    endpoint_url: AnyHttpUrl | None = None
    force_path_style: bool = False


class PeySettings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="PEY_", extra="ignore")

    api_key: SecretStr | None = None
    api_base_url: AnyHttpUrl = Field(default=AnyHttpUrl("https://api.pey.mx"))
    webhook_secret: SecretStr | None = None
    success_url: AnyHttpUrl = Field(default=AnyHttpUrl("https://salda.edggdev.cloud/payment-success"))
    back_url: AnyHttpUrl = Field(default=AnyHttpUrl("https://salda.edggdev.cloud/"))
    timeout_seconds: float = 12.0

    @property
    def is_configured(self) -> bool:
        return self.api_key is not None and bool(self.api_key.get_secret_value().strip())
