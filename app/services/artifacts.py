# app/services/artifacts.py
import json
from pathlib import Path
from typing import Any, Tuple, List

ART_DIR = (Path(__file__).resolve().parents[1] / "contracts").resolve()


def _ensure_hex(s: str) -> str:
    s = s.strip()
    return s if s.startswith("0x") else ("0x" + s)


def _flatten_abi(abi: Any) -> List[dict]:
    """
    Accepts abi in forms like: [ {...}, {...} ]  or  [ [ {...}, {...} ] ]
    Returns a flat list[dict].
    """
    if not isinstance(abi, list):
        raise RuntimeError("ABI is not a list")
    # Handle array-of-array case from Remix exports
    if len(abi) == 1 and isinstance(abi[0], list):
        abi = abi[0]
    # Basic sanity: expect dict items
    if not abi or not isinstance(abi[0], dict):
        raise RuntimeError("ABI shape not recognized (expected list[dict])")
    return abi  # type: ignore[return-value]


def _extract_from_metadata(meta: dict[str, Any]) -> Tuple[List[dict], str]:
    """
    Expects a Solidity metadata dict (keys: compiler, language, output, settings, sources).
    Returns (abi, bytecode).
    """
    out = meta.get("output") or {}
    abi = _flatten_abi(out.get("abi"))
    # Standard Solidity metadata location
    evm = out.get("evm") or {}
    bc = ((evm.get("bytecode") or {}).get("object")) or ""
    if not isinstance(bc, str) or not bc:
        raise RuntimeError("metadata: deployable bytecode not found")
    return abi, _ensure_hex(bc)


def load_art(name: str) -> Tuple[List[dict], str]:
    """
    Load ABI + deployable bytecode for a contract. Looks for:
      1) <ART_DIR>/<name>.json

    Accepts any of:
      - Full Solidity metadata JSON (with output.evm.bytecode.object)
      - Remix artifact with top-level {"abi": [...], "bytecode": "0x..."} or {"data":{"bytecode":{"object":"..."}}}
      - JSON that contains `_metadata` (string or dict) that itself is Solidity metadata
    """
    path = ART_DIR / f"{name}.json"
    if not path.exists():
        raise FileNotFoundError(f"No JSON for {name} in {ART_DIR}")

    with path.open("r", encoding="utf-8") as f:
        data = json.load(f)

    # Case A: Full metadata dict at top-level
    if isinstance(data.get("output"), dict) and "evm" in data["output"]:
        return _extract_from_metadata(data)

    # Case B: Remix artifact with top-level abi/bytecode (or bytecode under data.bytecode.object)
    abi_raw = data.get("abi")
    bytecode = data.get("bytecode")
    if not bytecode and isinstance(data.get("data"), dict):
        bytecode = (data["data"].get("bytecode") or {}).get("object")

    if isinstance(abi_raw, list) and isinstance(bytecode, str) and bytecode:
        abi = _flatten_abi(abi_raw)
        return abi, _ensure_hex(bytecode)

    # Case C: `_metadata` field holding Solidity metadata (string or dict)
    meta_raw = data.get("_metadata")
    if isinstance(meta_raw, str):
        meta = json.loads(meta_raw)
        return _extract_from_metadata(meta)
    if isinstance(meta_raw, dict):
        return _extract_from_metadata(meta_raw)

    # Case D: Some tools put abi at top, but evm.bytecode at top-level 'evm'
    evm = data.get("evm") or {}
    if isinstance(abi_raw, list) and isinstance(evm, dict):
        obj = (evm.get("bytecode") or {}).get("object")
        if isinstance(obj, str) and obj:
            abi = _flatten_abi(abi_raw)
            return abi, _ensure_hex(obj)

    raise RuntimeError(f"{name}: deployable bytecode not found")


if __name__ == "__main__":
    import sys
    nm = sys.argv[1] if len(sys.argv) > 1 else ""
    if not nm:
        print("Usage: python -m app.services.artifacts <ContractName>")
        raise SystemExit(2)
    a, b = load_art(nm)
    print(f"Loaded {nm}: abi={len(a)} items, bytecode_len={len(b)})")