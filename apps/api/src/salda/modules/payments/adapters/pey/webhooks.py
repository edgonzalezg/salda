import base64
import hashlib
import hmac
import time

from salda.config.settings import PeySettings

REPLAY_WINDOW_SECONDS = 300


class StandardWebhookVerifier:
    """Verifies Standard Webhooks (webhook-id, webhook-timestamp, webhook-signature)."""

    def __init__(self, settings: PeySettings) -> None:
        self._settings = settings

    def verify(self, *, raw_body: bytes, headers: dict[str, str]) -> bool:
        secret = self._settings.webhook_secret
        if secret is None or not secret.get_secret_value().strip():
            return False

        normalized = {k.lower(): v for k, v in headers.items()}
        msg_id = normalized.get("webhook-id", "")
        timestamp = normalized.get("webhook-timestamp", "")
        signature_header = normalized.get("webhook-signature", "")
        if not msg_id or not timestamp or not signature_header:
            return False

        try:
            ts = int(timestamp)
        except ValueError:
            return False
        if abs(time.time() - ts) > REPLAY_WINDOW_SECONDS:
            return False

        raw_secret = secret.get_secret_value().strip().removeprefix("whsec_")
        try:
            key = base64.b64decode(raw_secret)
        except ValueError:
            key = raw_secret.encode()

        signed = f"{msg_id}.{timestamp}.".encode() + raw_body
        expected = base64.b64encode(hmac.new(key, signed, hashlib.sha256).digest()).decode("ascii")

        for part in signature_header.split():
            version, _, candidate = part.partition(",")
            if version == "v1" and hmac.compare_digest(expected, candidate):
                return True
        return False
