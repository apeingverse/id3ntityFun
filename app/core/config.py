# app/config.py
import os
from urllib.parse import urlparse
from pydantic import BaseModel, Field
from dotenv import load_dotenv

# Load .env locally; in Render/production, env vars come from the platform
load_dotenv()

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

    # DB
    DATABASE_URL: str = os.getenv("DATABASE_URL", "postgresql+asyncpg://postgres:postgres@localhost:5432/glaria")

    # Other chain refs
    OPTIMISM_RPC_URL: str = os.getenv("OPTIMISM_RPC_URL", "https://mainnet.optimism.io")
    ID_REGISTRY_ADDRESS: str = os.getenv("ID_REGISTRY_ADDRESS", "0x00000000fc6c5f01fc30151999387bb99a9f489b")

    # Coinbase CDP
    CDP_KEY_NAME: str = os.getenv("CDP_KEY_NAME", "")
    CDP_KEY_SECRET: str = os.getenv("CDP_KEY_SECRET", "")
    CDP_API_BASE: str = os.getenv("CDP_API_BASE", "https://api.cdp.coinbase.com")

    # Auth / JWT
    JWT_SECRET: str = os.getenv("JWT_SECRET", "dev-secret-change-me")
    JWT_ALG: str = "HS256"
    ACCESS_TOKEN_EXPIRES_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRES_MINUTES", "43200"))

    # ── Blockchain (MOCA devnet) ───────────────────────────────────────────────
    RPC_URL: str = os.getenv("RPC_URL", "")
    CHAIN_ID: int = int(os.getenv("CHAIN_ID", "5151"))
    DEPLOYER_PRIVATE_KEY: str = os.getenv("DEPLOYER_PRIVATE_KEY", "")
    # optional: file path to read the key from (Render Secret Files)
    DEPLOYER_PRIVATE_KEY_FILE: str = os.getenv("DEPLOYER_PRIVATE_KEY_FILE", "")
    CAMPAIGN_MANAGER: str = os.getenv("CAMPAIGN_MANAGER", "")
    TREASURY: str = os.getenv("TREASURY", "")
    DEFAULT_TOTAL_SUPPLY: int = int(os.getenv("DEFAULT_TOTAL_SUPPLY", "1000000"))

    MULTICHAIN_API_KEY: str = os.getenv("MULTICHAIN_API_KEY", "")

    # Helpers
    def expected_domain(self) -> str:
        host = urlparse(self.NEXT_PUBLIC_URL).hostname
        return host or "www.apeingtest.com"

def build_settings() -> Settings:
    s = Settings()

    # If env var is empty, try reading the key from a secret file
    if not s.DEPLOYER_PRIVATE_KEY and s.DEPLOYER_PRIVATE_KEY_FILE:
        try:
            if os.path.exists(s.DEPLOYER_PRIVATE_KEY_FILE):
                with open(s.DEPLOYER_PRIVATE_KEY_FILE, "r", encoding="utf-8") as fh:
                    s.DEPLOYER_PRIVATE_KEY = fh.read().strip()
        except Exception:
            # Leave it empty; the sanity check below will raise
            pass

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

    # Minimal sanity checks for chain usage
    if not s.RPC_URL:
        raise RuntimeError("RPC_URL is required")
    if not s.DEPLOYER_PRIVATE_KEY:
        raise RuntimeError("DEPLOYER_PRIVATE_KEY (or DEPLOYER_PRIVATE_KEY_FILE) is required")

    return s

settings = build_settings()