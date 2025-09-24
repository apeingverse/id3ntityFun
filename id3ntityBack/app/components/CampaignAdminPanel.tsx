"use client";

import {
  useAccount,
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import { useMemo, useState } from "react";
import { ADDR, CHAIN_ID, CampaignManagerABI, RewardsVaultABI } from "../lib/contracts";

const ERC20_ABI = [
  { type: "function", name: "decimals", stateMutability: "view", inputs: [], outputs: [{ type: "uint8" }] },
] as const;

type Props = { campaignId: bigint };

export default function CampaignAdminPanel({ campaignId }: Props) {
  const { address } = useAccount();
  const isConnected = !!address;

  const [questId, setQuestId] = useState<string>("1");
  const [budgetHuman, setBudgetHuman] = useState<string>("1000");
  const [root, setRoot] = useState<string>("0x");

  // Read campaign
  const { data: camp } = useReadContract({
    chainId: CHAIN_ID,
    abi: CampaignManagerABI,
    address: ADDR.campaignMgr,
    functionName: "campaigns",
    args: [campaignId],
    query: { refetchInterval: 8000 },
  });

  const vaultAddr = camp?.[2] as `0x${string}` | undefined;
  const tokenAddrFromCampaign = camp?.[1] as `0x${string}` | undefined;

  // Reward token (via vault)
  const { data: vaultToken } = useReadContract({
    chainId: CHAIN_ID,
    abi: RewardsVaultABI,
    address: vaultAddr,
    functionName: "token",
    query: { enabled: !!vaultAddr },
  });

  const tokenForDecimals = (vaultToken as `0x${string}` | undefined) ?? tokenAddrFromCampaign;

  // token decimals with fallback to 18
  const { data: decRead } = useReadContract({
    chainId: CHAIN_ID,
    abi: ERC20_ABI,
    address: tokenForDecimals,
    functionName: "decimals",
    query: { enabled: !!tokenForDecimals },
  });
  const tokenDecimals = Number(decRead ?? 18);

  // to-wei converter using tokenDecimals
  const budgetWei = useMemo(() => {
    try {
      const s = budgetHuman.trim();
      if (!s) return 0n;
      const d = tokenDecimals;
      const [intRaw, fracRaw = ""] = s.startsWith(".") ? ["0", s.slice(1)] : s.split(".");
      const frac = (fracRaw + "0".repeat(d)).slice(0, d);
      return BigInt(intRaw || "0") * (10n ** BigInt(d)) + BigInt(frac || "0");
    } catch {
      return 0n;
    }
  }, [budgetHuman, tokenDecimals]);

  // writes
  const { writeContract, data: txHash, isPending } = useWriteContract();
  const { data: receipt } = useWaitForTransactionReceipt({ hash: txHash });

  const submitBudget = () =>
    writeContract({
      chainId: CHAIN_ID,
      abi: CampaignManagerABI,
      address: ADDR.campaignMgr,
      functionName: "setQuestBudget",
      args: [campaignId, BigInt(questId || "0"), budgetWei],
    });

  const pushRoot = () =>
    writeContract({
      chainId: CHAIN_ID,
      abi: CampaignManagerABI,
      address: ADDR.campaignMgr,
      functionName: "setMerkleRoot",
      args: [campaignId, BigInt(questId || "0"), root as `0x${string}`],
    });

  return (
    <div className="rounded-2xl p-4 shadow bg-white/5 border border-white/10 space-y-4">
      <h3 className="text-lg font-semibold">Campaign Admin</h3>

      <div className="text-sm opacity-80">
        <div><b>Campaign</b> #{campaignId.toString()}</div>
        <div><b>Connected</b>: {isConnected ? address : "no"}</div>
        <div><b>Vault Token</b>: {vaultToken ? String(vaultToken) : "…"}</div>
        <div><b>Token decimals</b>: {tokenDecimals}</div>
        {camp && (
          <div className="mt-1">
            <div>Start: {String(camp[4])} • End: {String(camp[5])} • Active: {camp[6] ? "yes" : "no"}</div>
            <div>RewardsVault: {String(vaultAddr)}</div>
            <div>Reward Token: {String(tokenForDecimals)}</div>
          </div>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-3">
        <div className="space-y-2">
          <div className="font-medium">Set Quest Budget</div>
          <input className="input" placeholder="questId" value={questId} onChange={(e) => setQuestId(e.target.value)} />
          <input className="input" placeholder="amount (human)" value={budgetHuman} onChange={(e) => setBudgetHuman(e.target.value)} />
          <button className="btn" disabled={isPending || !isConnected} onClick={submitBudget}>Set Budget</button>
        </div>

        <div className="space-y-2">
          <div className="font-medium">Set Merkle Root</div>
          <input className="input" placeholder="0x…64 hex" value={root} onChange={(e) => setRoot(e.target.value)} />
          <button
            className="btn"
            disabled={isPending || !isConnected || !(root.startsWith("0x") && root.length === 66)}
            onClick={pushRoot}
          >
            Set Root
          </button>
        </div>
      </div>

      {txHash && <div className="text-xs break-all">tx: {txHash}</div>}
      {receipt && <div className="text-xs">status: {receipt.status}</div>}

      <style jsx>{`
        .input { width: 100%; padding: .6rem .8rem; border-radius: .75rem; background: #1114; border: 1px solid #fff2; }
        .btn { padding: .6rem .9rem; border-radius: .75rem; background: #2563eb; color: white; }
      `}</style>
    </div>
  );
}
