# app/security/jwks.py

import os
from jwcrypto import jwk

AIRKIT_KEY_ID = os.getenv("AIRKIT_KEY_ID")
PUBLIC_KEY_PATH = os.getenv("AIRKIT_PUBLIC_KEY_PATH", "/etc/secrets/airkit_public.key")

if not AIRKIT_KEY_ID or not PUBLIC_KEY_PATH:
    raise RuntimeError("AIRKIT_KEY_ID and AIRKIT_PUBLIC_KEY_PATH must be set for JWKS")

_cached_jwk = None

def get_jwks_dict():
    global _cached_jwk
    if _cached_jwk is None:
        with open(PUBLIC_KEY_PATH, "rb") as f:
            pub_pem = f.read()
        jwk_key = jwk.JWK.from_pem(pub_pem)
        pub_jwk = jwk_key.export_public(as_dict=True)
        pub_jwk["kid"] = AIRKIT_KEY_ID
        pub_jwk["use"] = "sig"
        pub_jwk["alg"] = "ES256"   
        _cached_jwk = {"keys": [pub_jwk]}
    return _cached_jwk
