import json, os
from web3 import Web3

def load_artifact(name: str):
    p = os.path.join(os.path.dirname(__file__), "..", "contracts", f"{name}.json")
    with open(p, "r") as f:
        j = json.load(f)
    return j["abi"], Web3.to_bytes(hexstr=j["bytecode"])