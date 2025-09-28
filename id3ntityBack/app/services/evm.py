# app/services/evm.py
from __future__ import annotations
from typing import Dict, Any, Tuple
from web3 import Web3
from web3.types import TxParams
from app.core.config import settings

w3 = Web3(Web3.HTTPProvider(settings.RPC_URL))
deployer = w3.eth.account.from_key(settings.DEPLOYER_PRIVATE_KEY)

GWEI = 10**9


def _supports_1559() -> bool:
    """
    Heuristic: if pending block has baseFeePerGas, assume EIP-1559.
    """
    try:
        blk = w3.eth.get_block("pending")
        return bool(blk and "baseFeePerGas" in blk and blk["baseFeePerGas"] is not None)
    except Exception:
        return False


def _get_priority_fee() -> int:
    """
    web3 v6 exposes Eth.max_priority_fee as a property; some providers may not support it.
    """
    try:
        mpf = getattr(w3.eth, "max_priority_fee", None)
        if callable(mpf):
            mpf = mpf()  # older shapes as a method
        if mpf is not None:
            return int(mpf)
    except Exception:
        pass
    # fallback priority fee if RPC doesn't support the call
    return int(1.5 * GWEI)


def _fill_fee_fields(tx: TxParams) -> TxParams:
    """
    Mutually exclusive fee fields:
      - 1559: maxFeePerGas + maxPriorityFeePerGas (no gasPrice)
      - Legacy: gasPrice (no 1559 keys)
    """
    tx = dict(tx)  # copy

    if _supports_1559():
        # strip legacy
        tx.pop("gasPrice", None)

        priority = _get_priority_fee()
        try:
            base = w3.eth.get_block("pending").get("baseFeePerGas") or 0
        except Exception:
            base = 0
        max_fee = int(base) * 2 + int(priority)

        tx.setdefault("maxPriorityFeePerGas", int(priority))
        tx.setdefault("maxFeePerGas", int(max_fee))
        # just in case caller provided legacy accidentally
        tx.pop("gasPrice", None)
    else:
        # legacy
        tx.pop("maxFeePerGas", None)
        tx.pop("maxPriorityFeePerGas", None)
        tx.setdefault("gasPrice", int(w3.eth.gas_price))
    return tx


def _estimate_and_fill(tx: TxParams) -> TxParams:
    """
    Fill from/chainId/nonce, normalize fee fields, estimate gas with a small buffer.
    """
    tx = dict(tx)
    tx.setdefault("from", deployer.address)
    tx.setdefault("chainId", int(settings.CHAIN_ID))
    tx.setdefault("nonce", w3.eth.get_transaction_count(deployer.address))

    # normalize fees first so estimateGas doesn't see conflicting fields
    tx = _fill_fee_fields(tx)

    # estimate gas then add ~15% buffer
    gas = w3.eth.estimate_gas(tx)
    tx["gas"] = int(int(gas) * 1.15)
    return tx


def _get_raw_tx_bytes(signed) -> bytes:
    """
    Handle both attribute names across eth-account/web3 versions.
    """
    raw = getattr(signed, "rawTransaction", None)
    if raw is None:
        raw = getattr(signed, "raw_transaction", None)
    if raw is None and isinstance(signed, dict):
        raw = signed.get("rawTransaction") or signed.get("raw_transaction")
    if raw is None:
        raise TypeError(f"Unexpected SignedTransaction type: {type(signed)}; attrs={dir(signed)}")
    return raw


def send_and_wait(tx: TxParams) -> Tuple[bytes, Any]:
    """
    Prepare -> sign -> send -> wait. Returns (tx_hash, receipt).
    """
    prepared = _estimate_and_fill(tx)
    signed = deployer.sign_transaction(prepared)
    raw = _get_raw_tx_bytes(signed)
    txh = w3.eth.send_raw_transaction(raw)
    rcpt = w3.eth.wait_for_transaction_receipt(txh)
    return txh, rcpt