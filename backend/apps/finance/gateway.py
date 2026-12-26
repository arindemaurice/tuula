import hashlib
import hmac
import json
import os
import urllib.error
import urllib.request


def get_payment_gateway_config() -> dict:
    return {
        "base_url": os.environ.get("PAYMENT_API_BASE_URL", "").strip().rstrip("/"),
        "api_key": os.environ.get("PAYMENT_API_KEY", "").strip(),
        "webhook_secret": os.environ.get("PAYMENT_WEBHOOK_SECRET", "").strip(),
    }


def is_gateway_configured() -> bool:
    cfg = get_payment_gateway_config()
    return bool(cfg["base_url"] and cfg["api_key"])


def initiate_gateway_collection(
    *,
    amount: int,
    currency: str,
    reference: str,
    phone_number: str = "",
    email: str = "",
    description: str = "",
) -> dict:
    """Initiate a payment collection via the configured external REST payment gateway.

    Credentials are read strictly from environment variables (PAYMENT_API_BASE_URL / PAYMENT_API_KEY).
    """
    cfg = get_payment_gateway_config()
    if not cfg["base_url"] or not cfg["api_key"]:
        raise RuntimeError("Online payment gateway is not configured on this server.")

    payload = {
        "amount": amount,
        "currency": currency,
        "reference": reference,
        "phone_number": phone_number,
        "email": email,
        "description": description or f"Tuula rent payment ({reference})",
    }
    req = urllib.request.Request(
        url=f"{cfg['base_url']}/collections",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {cfg['api_key']}",
            "Content-Type": "application/json",
            "Accept": "application/json",
            "Idempotency-Key": reference,
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            body = json.loads(resp.read().decode("utf-8") or "{}")
            return {"ok": 200 <= resp.status < 300, "status_code": resp.status, "data": body}
    except urllib.error.HTTPError as exc:
        raw = exc.read().decode("utf-8", errors="ignore")
        return {"ok": False, "status_code": exc.code, "error": raw[:400]}
    except urllib.error.URLError as exc:
        return {"ok": False, "status_code": 502, "error": str(exc.reason)[:400]}


def verify_webhook_signature(raw_body: bytes, signature_header: str) -> bool:
    """Verify HMAC-SHA256 webhook signature when PAYMENT_WEBHOOK_SECRET is configured."""
    secret = get_payment_gateway_config()["webhook_secret"]
    if not secret:
        return False
    expected = hmac.new(secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()
    provided = (signature_header or "").strip().lower()
    if provided.startswith("sha256="):
        provided = provided[7:]
    return hmac.compare_digest(expected, provided)
