from __future__ import annotations
from typing import Dict
from web3 import Web3

from app.core.config import settings
from app.services.evm import w3, deployer, send_and_wait
from app.services.contract import load_artifact

DECIMALS = 18  # fixed

def _to_wei(human: int | str) -> int:
    return int(human) * (10 ** DECIMALS)

def launch_token_and_vault(
    *,
    name: str,
    symbol: str,
    creator_address: str,         # ONLY this comes from the request
    total_supply_human: int | str # whole-token input (e.g. 1_000_000)
) -> Dict[str, str]:

    your_wallet = w3.to_checksum_address(deployer.address)       # deployer == initialOwner
    treasury    = w3.to_checksum_address(settings.TREASURY)
    creator     = w3.to_checksum_address(creator_address)

    print("\n================= Launch Flow (Token + Vault) =================")
    print(f"RPC:          {settings.RPC_URL}")
    print(f"CHAIN_ID:     {settings.CHAIN_ID}")
    print(f"Deployer/EOA: {your_wallet}  (also token.initialOwner)")
    print(f"Treasury:     {treasury}")
    print(f"Creator:      {creator}")
    print(f"Token:        {name} / {symbol} / {DECIMALS}")
    print(f"Supply(human): {total_supply_human}")
    print("===============================================================\n")

    # [1] Deploy token (owner = your_wallet)
    token_abi, token_bin = load_artifact("LaunchERC20Simple")
    Token = w3.eth.contract(abi=token_abi, bytecode=token_bin)

    print("[1] Deploying LaunchERC20Simple …")
    tx = Token.constructor(name, symbol, DECIMALS, your_wallet).build_transaction({
        "from": your_wallet,
    })
    txh_token, r_token = send_and_wait(tx)
    token_addr = Web3.to_checksum_address(r_token.contractAddress)
    print(f"    tx(deployToken): {txh_token.hex() if hasattr(txh_token,'hex') else txh_token}")
    print(f"    -> token:        {token_addr}")

    # [2] Deploy vault (owner/manager = your_wallet, creator = user)
    vault_abi, vault_bin = load_artifact("SimpleCampaignVault")
    Vault = w3.eth.contract(abi=vault_abi, bytecode=vault_bin)

    print("[2] Deploying SimpleCampaignVault …")
    tx = Vault.constructor(
        token_addr,
        your_wallet,   # owner
        your_wallet,   # manager
        treasury,      # treasury
        creator,       # creator
        3333,          # _bpsCampaign
        3333,          # _bpsCreator
        3334,          # _bpsTreasury
    ).build_transaction({ "from": your_wallet })
    txh_vault, r_vault = send_and_wait(tx)
    vault_addr = Web3.to_checksum_address(r_vault.contractAddress)
    print(f"    tx(deployVault): {txh_vault.hex() if hasattr(txh_vault,'hex') else txh_vault}")
    print(f"    -> vault:        {vault_addr}")

    # [3] Mint supply to vault (must be called by token owner == your_wallet)
    print("[3] Minting to vault …")
    token = w3.eth.contract(address=token_addr, abi=token_abi)
    amount_wei = _to_wei(total_supply_human)
    tx = token.functions.mint(vault_addr, amount_wei).build_transaction({ "from": your_wallet })
    txh_mint, _ = send_and_wait(tx)
    print(f"    tx(mint):        {txh_mint.hex() if hasattr(txh_mint,'hex') else txh_mint}")

    # [4] initialize()
    print("[4] Initializing vault …")
    vault = w3.eth.contract(address=vault_addr, abi=vault_abi)
    tx = vault.functions.initialize().build_transaction({ "from": your_wallet })
    txh_init, _ = send_and_wait(tx)
    print(f"    tx(initialize):  {txh_init.hex() if hasattr(txh_init,'hex') else txh_init}")

    return {
        "token": token_addr,
        "vault": vault_addr,
        "txHashes": {
            "deployToken": txh_token.hex() if hasattr(txh_token, "hex") else str(txh_token),
            "deployVault": txh_vault.hex() if hasattr(txh_vault, "hex") else str(txh_vault),
            "mint":        txh_mint.hex() if hasattr(txh_mint, "hex") else str(txh_mint),
            "initialize":  txh_init.hex() if hasattr(txh_init, "hex") else str(txh_init),
        },
    }