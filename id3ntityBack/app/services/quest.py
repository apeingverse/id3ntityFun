# app/services/quests.py
from __future__ import annotations

from decimal import Decimal, ROUND_DOWN
from typing import Dict, Optional, Any, Iterable, Tuple, List
from web3 import Web3

from app.services.evm import w3, deployer, send_and_wait
from app.services.contract import load_artifact

DECIMALS = 18
TEN18 = 10 ** DECIMALS


# ---------- small helpers ----------
def _to_wei(human: int | str) -> int:
    """
    Convert human units -> wei (18 decimals). Accepts int or numeric string like "10" or "10.5".
    Fractions are rounded down.
    """
    q = (Decimal(str(human)) * Decimal(TEN18)).to_integral_value(rounding=ROUND_DOWN)
    return int(q)


def _from_wei_str(wei: int | None) -> Optional[str]:
    if wei is None:
        return None
    v = Decimal(int(wei)) / Decimal(TEN18)
    # pretty string (strip trailing zeros)
    s = f"{v:.18f}".rstrip("0").rstrip(".")
    return s or "0"

from typing import Dict, Any

# ---------- quest budget (fund the quest) ----------
def create_quest_budget(
    *,
    vault_address: str,
    campaign_id: int,
    amount_human: int | str,
) -> Dict[str, Any]:
    """
    Calls: SimpleCampaignVault.addCampaignBudget(campaignId, amountWei)
    Must be called by vault owner/manager — we use the backend deployer key.
    """
    print("[create_quest_budget] ENTER function")
    print(f"[create_quest_budget] inputs -> vault_address={vault_address}, campaign_id={campaign_id}, amount_human={amount_human}")

    vault = Web3.to_checksum_address(vault_address)
    print(f"[create_quest_budget] checksummed vault address: {vault}")

    abi, _ = load_artifact("SimpleCampaignVault")
    #print(f"[create_quest_budget] loaded artifact for SimpleCampaignVault (abi length: {len(abi)})")

    vault_c = w3.eth.contract(address=vault, abi=abi)
    print("[create_quest_budget] contract instance created")

    amount_wei = _to_wei(amount_human)
    print(f"[create_quest_budget] amount conversion: human={amount_human} -> wei={amount_wei}")

    tx = vault_c.functions.addCampaignBudget(
        int(campaign_id), amount_wei
    ).build_transaction({"from": deployer.address})
    print("[create_quest_budget] transaction built")
    print(f"[create_quest_budget] tx keys: {list(tx.keys())}")

    txh, _rcpt = send_and_wait(tx)
    print(f"[create_quest_budget] transaction sent, txHash={txh.hex() if hasattr(txh, 'hex') else txh}")

    # best-effort readback
    remaining = None
    try:
        print(f"[create_quest_budget] attempting readback for campaignId={campaign_id}")
        remaining = vault_c.functions.campaignBudgetRemaining(int(campaign_id)).call()
        print(f"[create_quest_budget] readback success: remaining={remaining}")
    except Exception as e:
        print(f"[create_quest_budget] readback failed: {e}")

    result = {
        "vault": vault,
        "campaignId": int(campaign_id),
        "amountHuman": _from_wei_str(amount_wei),                 # human
        "txHash": txh.hex() if hasattr(txh, "hex") else str(txh),
        "budgetRemainingHuman": _from_wei_str(remaining) if remaining is not None else None,         # human
    }

    print(f"[create_quest_budget] EXIT function -> result={result}")
    return result



# ---------- allowlist completers (per user or batch) ----------
def add_eligibles(
    *,
    vault_address: str,
    campaign_id: int,
    entries: Iterable[Tuple[str, int | str]],   # [(account, amountHuman), ...]
) -> Dict[str, Any]:
    """
    Calls: SimpleCampaignVault.addEligibles(campaignId, accounts[], amounts[])
    Deducts from campaign budget and sets claimable for each account.
    """
    vault = Web3.to_checksum_address(vault_address)
    abi, _ = load_artifact("SimpleCampaignVault")
    vault_c = w3.eth.contract(address=vault, abi=abi)

    accounts: List[str] = []
    amounts_wei: List[int] = []
    items_human: List[Tuple[str, str]] = []

    for acct, amt in entries:
        ca = Web3.to_checksum_address(acct)
        accounts.append(ca)
        amounts_wei.append(_to_wei(amt))
        items_human.append((ca, str(amt)))

    # optional precheck
    try:
        remaining = int(vault_c.functions.campaignBudgetRemaining(int(campaign_id)).call())
        if sum(amounts_wei) > remaining:
            raise ValueError("sum(amounts) exceeds campaign budget remaining")
    except Exception:
        pass  # view may not exist on some builds; ignore

    tx = vault_c.functions.addEligibles(
        int(campaign_id),
        accounts,
        amounts_wei,
    ).build_transaction({"from": deployer.address})
    txh, _rcpt = send_and_wait(tx)

    # read new remaining (best-effort)
    new_remaining = None
    try:
        new_remaining = int(vault_c.functions.campaignBudgetRemaining(int(campaign_id)).call())
    except Exception:
        pass

    total_added_human = str(sum(Decimal(str(h)) for _a, h in entries))

    return {
        "vault": vault,
        "campaignId": int(campaign_id),
        "items": [{"account": a, "amount": amt} for (a, amt) in items_human],  # human
        "totalAdded": total_added_human,                                        # human
        "budgetRemainingHuman": _from_wei_str(new_remaining),                   # human
        "txHash": txh.hex() if hasattr(txh, "hex") else str(txh),
    }