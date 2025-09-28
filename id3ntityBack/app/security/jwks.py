import os
from jwcrypto import jwk

AIRKIT_KEY_ID = os.getenv("AIRKIT_KEY_ID")
PUBLIC_KEY_PATH = os.getenv("AIRKIT_PUBLIC_KEY_PATH", "app/keys/airkit_public.key")

if not AIRKIT_KEY_ID or not PUBLIC_KEY_PATH:
    raise RuntimeError("AIRKIT_KEY_ID and PUBLIC_KEY_PATH must be set for JWKS")

_cached_jwk = None

def get_jwks_dict():
    global _cached_jwk
    if _cached_jwk is None:
        print(f"🔍 [JWKS] Loading public key from {PUBLIC_KEY_PATH} (kid={AIRKIT_KEY_ID})")

        with open(PUBLIC_KEY_PATH, "rb") as f:
            pub_pem = f.read()

        # Debug: show first 60 chars of PEM
        print("📜 [JWKS] Public PEM (first 60 chars):", pub_pem.decode("utf-8")[:60], "...")

        # Convert to JWK
        jwk_key = jwk.JWK.from_pem(pub_pem)
        pub_jwk = jwk_key.export_public(as_dict=True)

        print("✅ [JWKS] Exported raw JWK:", pub_jwk)

        # Attach required metadata
        pub_jwk.update({
            "kid": AIRKIT_KEY_ID,
            "use": "sig",
            "alg": "ES256",
            "kty": "EC"
        })

        # Debug: confirm required fields
        if not pub_jwk.get("x") or not pub_jwk.get("y") or not pub_jwk.get("crv"):
            print("❌ [JWKS] Missing required EC fields in JWK:", pub_jwk)
            raise RuntimeError(f"Exported EC JWK missing x/y/crv fields: {pub_jwk}")

        print("🔑 [JWKS] Final JWK (with kid/alg/kty):", pub_jwk)

        _cached_jwk = {"keys": [pub_jwk]}
        print("✅ [JWKS] Cached JWKS dict ready")

    return _cached_jwk