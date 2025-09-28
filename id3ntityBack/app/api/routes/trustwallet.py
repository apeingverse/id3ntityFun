from fastapi import APIRouter, Query, HTTPException
from app.services.trust_service import compute_trust_score, EXPLORER_BASE

router = APIRouter()

from fastapi import APIRouter, Query, HTTPException
from app.services.trust_service import compute_trust_score, EXPLORER_BASE

router = APIRouter()

@router.get("/trustwallet")
def trustwallet(
    address: str = Query(..., description="Wallet address to check")
):
    if not address.startswith("0x") or len(address) != 42:
        raise HTTPException(status_code=400, detail="Invalid Ethereum-compatible address")

    results = {}
    for chain in EXPLORER_BASE.keys():
        try:
            results[chain] = compute_trust_score(chain, address)
        except Exception as e:
            results[chain] = {"error": str(e)}

    return {"address": address, "chains": results}