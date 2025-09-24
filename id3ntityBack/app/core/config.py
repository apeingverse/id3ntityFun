import os
from urllib.parse import urlparse
from pydantic import BaseModel, Field

def _split_csv(val: str | None) -> list[str]:
    return [v.strip() for v in (val or "").split(",") if v.strip()]

class Settings(BaseModel):
    # App
    APP_NAME: str = "Glaria Backend"
    ENV: str = os.getenv("ENV", "development")

    # AirKit
    AIRKIT_KEY_ID: str = os.getenv("AIRKIT_KEY_ID", "")
    AIRKIT_PARTNER_ID: str = os.getenv("AIRKIT_PARTNER_ID", "")
    AIRKIT_ISSUER_DID: str = os.getenv("AIRKIT_ISSUER_DID", "")
    AIRKIT_VERIFIER_DID: str = os.getenv("AIRKIT_VERIFIER_DID", "")
    AIRKIT_JWKS_URL: str = os.getenv("AIRKIT_JWKS_URL", "")
    AIRKIT_PRIVATE_KEY_PATH: str = os.getenv("AIRKIT_PRIVATE_KEY_PATH", "app/keys/airkit_private.key")
    AIRKIT_PUBLIC_KEY_PATH: str = os.getenv("AIRKIT_PUBLIC_KEY_PATH", "app/keys/airkit_public.key")

    # X (Twitter) OAuth
    X_API_KEY: str = os.getenv("X_API_KEY", "")
    X_API_KEY_SECRET: str = os.getenv("X_API_KEY_SECRET", "")
    X_REDIRECT_URI: str = os.getenv("X_REDIRECT_URI", "https://api.id3ntity.fun/auth/x/callback")

    # CORS / Frontend
    NEXT_PUBLIC_URL: str = os.getenv("NEXT_PUBLIC_URL", "https://www.apeingtest.com")
    ALLOW_ORIGINS: list[str] = Field(default_factory=list)

    # DB (unchanged)
    DATABASE_URL: str = os.getenv("DATABASE_URL", "postgresql+asyncpg://postgres:postgres@localhost:5432/glaria")

    # Chain (unchanged)
    OPTIMISM_RPC_URL: str = os.getenv("OPTIMISM_RPC_URL", "https://mainnet.optimism.io")
    ID_REGISTRY_ADDRESS: str = os.getenv("ID_REGISTRY_ADDRESS", "0x00000000fc6c5f01fc30151999387bb99a9f489b")

    # CDP auth (v2)
    CDP_KEY_NAME: str = os.getenv("CDP_KEY_NAME", "")        # organizations/<org_id>/apiKeys/<key_id>
    CDP_KEY_SECRET: str = os.getenv("CDP_KEY_SECRET", "")    # privateKey from JSON (base64)
    CDP_API_BASE: str = os.getenv("CDP_API_BASE", "https://api.cdp.coinbase.com")  # host only

    # Auth / JWT for your own API
    JWT_SECRET: str = os.getenv("JWT_SECRET", "dev-secret-change-me")
    JWT_ALG: str = "HS256"
    ACCESS_TOKEN_EXPIRES_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRES_MINUTES", "43200"))  # 30 days

    def expected_domain(self) -> str:
        host = urlparse(self.NEXT_PUBLIC_URL).hostname
        return host or "www.apeingtest.com"

def build_settings() -> Settings:
    s = Settings()

    # Ensure async driver for SQLAlchemy
    if s.DATABASE_URL.startswith("postgresql://") and "+asyncpg" not in s.DATABASE_URL:
        s.DATABASE_URL = s.DATABASE_URL.replace("postgresql://", "postgresql+asyncpg://", 1)

    # CORS
    env_origins = _split_csv(os.getenv("ALLOWED_ORIGINS"))
    if env_origins:
        s.ALLOW_ORIGINS = env_origins
    else:
        dom = s.expected_domain()
        apex = dom.removeprefix("www.")
        s.ALLOW_ORIGINS = [
            f"https://{dom}",
            f"https://{apex}",
            s.NEXT_PUBLIC_URL,
            "http://localhost:3000",
            "http://localhost:5173",
        ]
    return s

settings = build_settings()
