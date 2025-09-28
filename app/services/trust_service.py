import requests
import time
from fastapi import HTTPException
from typing import Dict

from app.core.config import settings

API_KEY = settings.MULTICHAIN_API_KEY

EXPLORER_API_KEYS = {
    "ethereum": API_KEY,
    "bsc": API_KEY,
    "arbitrum": API_KEY,
    "polygon": API_KEY,
}

# 🌐 Base URLs for supported chains
EXPLORER_BASE = {
    "ethereum": "https://api.etherscan.io/api",
    "bsc": "https://api.bscscan.com/api",
    "arbitrum": "https://api.arbiscan.io/api",
    "polygon": "https://api.polygonscan.com/api",
}

# ✅ Reputable protocols across multiple chains
REPUTABLE_PROTOCOLS = {
    "ethereum": {
        "Uniswap": ["0x5C69bEe701ef814a2B6a3EDD4B1652CB9cc5aA6f"],
        "Aave": ["0x3DfD71c0d5C5C5f9E1Ebc9e6D2D6E77A7e1eD5D4"],
    },
    "bsc": {
        "PancakeSwap": ["0x10ED43C718714eb63d5aA57B78B54704E256024E"],
    },
    "arbitrum": {
        "GMX": ["0xfc5A1a6EB076a2C7aD06eD22C90d7E710E35ad0a"],
    },
    "polygon": {
        "QuickSwap": ["0xa5E0829CaCEd8fFDD4De3c43696c57F7D7A678ff"],
    },
}

# 🚨 Example flagged contracts
FLAGGED_CONTRACTS = {
    "ethereum": {
        "ScamToken": ["0x1234567890abcdef1234567890abcdef12345678"],
    }
}


def fetch_transactions(chain: str, address: str):
    if chain not in EXPLORER_BASE:
        raise HTTPException(status_code=400, detail="Unsupported chain")

    url = (
        f"{EXPLORER_BASE[chain]}?module=account&action=txlist"
        f"&address={address}&startblock=0&endblock=99999999&sort=asc"
        f"&apikey={EXPLORER_API_KEYS[chain]}"
    )
    resp = requests.get(url).json()
    if resp.get("status") != "1":
        return []
    return resp.get("result", [])


def compute_trust_score(chain: str, address: str) -> Dict:
    txs = fetch_transactions(chain, address)

    if not txs:
        return {"score": 0, "flags": ["No history found"], "address": address, "chain": chain}

    first_tx_time = int(txs[0]["timeStamp"])
    wallet_age_days = (time.time() - first_tx_time) / 86400
    tx_count = len(txs)

    score, flags = 0, []

    # Wallet age
    if wallet_age_days > 365:
        score += 20
    elif wallet_age_days > 180:
        score += 15
    elif wallet_age_days > 30:
        score += 10
    else:
        score += 3
        flags.append("New wallet")

    # Transaction count
    if tx_count > 500:
        score += 20
    elif tx_count > 100:
        score += 15
    elif tx_count > 20:
        score += 10
    else:
        score += 2
        flags.append("Low activity")

    # Protocol interactions
    interacted_protocols = set()
    chain_protocols = REPUTABLE_PROTOCOLS.get(chain, {})
    for tx in txs:
        to_addr = tx["to"].lower() if tx["to"] else ""
        for proto, addrs in chain_protocols.items():
            if to_addr in [a.lower() for a in addrs]:
                interacted_protocols.add(proto)

    if interacted_protocols:
        score += min(len(interacted_protocols) * 10, 20)
    else:
        flags.append("No DeFi activity")

    # Flagged contracts
    chain_flagged = FLAGGED_CONTRACTS.get(chain, {})
    for tx in txs:
        to_addr = tx["to"].lower() if tx["to"] else ""
        for _, addrs in chain_flagged.items():
            if to_addr in [a.lower() for a in addrs]:
                score -= 30
                flags.append("Interacted with flagged contract")

    score = max(0, min(100, score))

    return {
        "chain": chain,
        "address": address,
        "score": score,
        "flags": flags,
        "protocols": list(interacted_protocols),
        "tx_count": tx_count,
        "wallet_age_days": int(wallet_age_days),
    }