import boto3
from botocore.config import Config
from botocore.exceptions import BotoCoreError, ClientError

from salda.config.settings import StorageSettings
from salda.shared.domain.errors import UnavailableError


def s3_client(settings: StorageSettings):
    return boto3.client(
        "s3",
        region_name=settings.region,
        endpoint_url=(str(settings.endpoint_url) if settings.endpoint_url is not None else None),
        config=Config(
            connect_timeout=2,
            read_timeout=3,
            retries={"total_max_attempts": 2},
            s3={"addressing_style": "path" if settings.force_path_style else "auto"},
        ),
    )


class S3ReadinessProbe:
    def __init__(self, settings: StorageSettings) -> None:
        self._settings = settings

    def check_ready(self) -> None:
        try:
            s3_client(self._settings).head_bucket(Bucket=self._settings.bucket)
        except (BotoCoreError, ClientError) as error:
            raise UnavailableError(
                "storage_unavailable", "Object storage is unavailable"
            ) from error


def initialize_local_bucket() -> None:
    settings = StorageSettings()
    if settings.endpoint_url is None:
        raise RuntimeError("A local object storage endpoint is required")
    client = s3_client(settings)
    try:
        client.head_bucket(Bucket=settings.bucket)
    except ClientError as error:
        if error.response["ResponseMetadata"]["HTTPStatusCode"] != 404:
            raise
        client.create_bucket(Bucket=settings.bucket)
