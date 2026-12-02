
from functools import lru_cache

import jwt
from jwt import PyJWKClient
from jwt.exceptions import InvalidTokenError

from app.core.config import settings


SUPABASE_URL = settings.SUPABASE_URL.rstrip("/")

JWKS_URL = f"{SUPABASE_URL}/auth/v1/.well-known/jwks.json"
TOKEN_ISSUER = f"{SUPABASE_URL}/auth/v1"


@lru_cache(maxsize=1)
def get_jwks_client() -> PyJWKClient:
    return PyJWKClient(
        JWKS_URL,
        cache_keys=True,
        lifespan=3600,
        timeout=10,
    )


def verify_supabase_token(token: str) -> dict:
    try:
        signing_key = get_jwks_client().get_signing_key_from_jwt(token)

        payload = jwt.decode(
            token,
            signing_key.key,
            algorithms=["ES256"],
            issuer=TOKEN_ISSUER,
            options={
                "require": ["exp", "iat", "sub"],
                "verify_aud": False,
            },
        )

        if payload.get("aud") != "authenticated":
            raise InvalidTokenError("Invalid token audience.")

        return payload

    except InvalidTokenError as exc:
        print("SUPABASE JWT ERROR:", type(exc).__name__, str(exc))
        raise ValueError("Invalid or expired access token.") from exc

    except Exception as exc:
        print("SUPABASE VERIFICATION ERROR:", type(exc).__name__, str(exc))
        raise ValueError("Unable to verify Supabase access token.") from exc
