# app/main.py

from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.security.jwks import get_jwks_dict
from app.core.config import settings
from app.api.routes.auth import router as auth_router
from app.api.routes import testdb, x_auth

app = FastAPI(title=settings.APP_NAME)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOW_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {"status": "✅ Connected", "service": "Identity Backend"}

@app.get("/health")
async def health():
    return {"ok": True}

@app.get("/.well-known/jwks.json")
def jwks():
    return get_jwks_dict()

app.include_router(auth_router)
app.include_router(testdb.router)
app.include_router(x_auth.router)
