"use client";

import {
  useAccount,
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import { useEffect, useMemo, useState } from "react";
import { ADDR, CHAIN_ID, RewardsVaultABI, CampaignManagerABI } from "../lib/contracts";

type Hex = `0x${string}`;

type ClaimLeaf = {
  index: number;
  amount: string;   // wei as decimal string
  proof: Hex[];
};

type ProofFile = {
  questId: number | string;
  root: Hex;
  token?: Hex;
  leaves?: Record<string, ClaimLeaf>;
  claims?: Record<string, ClaimLeaf>;
};

function isProofFile(x: unknown): x is ProofFile {
  if (!x || typeof x !== "object") return false;
  const o = x as Record<string, unknown>;
  return typeof o.root === "string" && (typeof o.leaves === "object" || typeof o.claims === "object");
}

export default function ClaimPanel() {
  const { address } = useAccount();
  const [campaignId, setCampaignId] = useState<string>("1");
  const [proofFile, setProofFile] = useState<ProofFile | null>(null);

  // Discover the correct rewards vault for this campaign ID
  const { data: camp } = useReadContract({
    chainId: CHAIN_ID,
    abi: CampaignManagerABI,
    address: ADDR.campaignMgr,
    functionName: "campaigns",
    args: [BigInt(campaignId || "0")],
    query: { refetchInterval: 10_000 },
  });
  const vaultAddr = (camp?.[2] as Hex | undefined) ?? undefined;

  // Optional: show the reward token
  const { data: vaultToken } = useReadContract({
    chainId: CHAIN_ID,
    abi: RewardsVaultABI,
    address: vaultAddr,
    functionName: "token",
    query: { enabled: !!vaultAddr },
  });

  // Load the proofs JSON from /public/proofs
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/proofs/campaign-${campaignId}.json`, { cache: "no-store" });
        if (!res.ok) {
          if (!cancelled) setProofFile(null);
          return;
        }
        const json: unknown = await res.json();
        if (!cancelled) setProofFile(isProofFile(json) ? json : null);
      } catch (err) {
        console.warn("Failed to load proof file:", err);
        if (!cancelled) setProofFile(null);
      }
    })();
    return () => { cancelled = true; };
  }, [campaignId]);

  // Find this wallet’s claim
  const claimForUser = useMemo(() => {
    if (!address || !proofFile) return undefined;
    const table = (proofFile.claims ?? proofFile.leaves ?? {}) as Record<string, ClaimLeaf>;
    const row = table[address.toLowerCase()];
    if (!row) return undefined;
    const questId = typeof proofFile.questId === "string" ? proofFile.questId : String(proofFile.questId);
    return { questId, ...row };
  }, [address, proofFile]);

  // Claim
  const { writeContract, data: txHash, isPending } = useWriteContract();
  const { data: receipt } = useWaitForTransactionReceipt({ hash: txHash });

  const doClaim = () => {
    if (!address || !vaultAddr || !claimForUser) return;

    writeContract({
      chainId: CHAIN_ID,
      abi: RewardsVaultABI,
      address: vaultAddr,
      functionName: "claim", // multi-campaign variant
      args: [
        BigInt(campaignId),                   // campaignId
        BigInt(claimForUser.questId),         // questId
        address,                              // account
        BigInt(claimForUser.index),           // index
        BigInt(claimForUser.amount),          // amount (wei)
        claimForUser.proof,                   // proof
      ],
    });
  };

  return (
    <div className="rounded-2xl p-4 shadow bg-white/5 border border-white/10 space-y-4">
      <h3 className="text-lg font-semibold">Claim Rewards</h3>

      <div className="grid md:grid-cols-2 gap-3 items-end">
        <div>
          <label className="block text-sm opacity-80">Campaign ID</label>
          <input
            className="input"
            value={campaignId}
            onChange={(ev) => setCampaignId(ev.target.value)}
          />
        </div>
        <div className="text-sm opacity-80 leading-6">
          <div>Vault: {vaultAddr ?? "(loading…)"}</div>
          <div>Token: {vaultToken ? String(vaultToken) : "…"}</div>
          {proofFile?.root && (
            <div className="truncate">File root: {proofFile.root.slice(0, 10)}…{proofFile.root.slice(-8)}</div>
          )}
        </div>
      </div>

      {!address && <div className="text-sm">Connect wallet to continue.</div>}

      {address && !claimForUser && (
        <div className="text-sm">
          No entry for <code className="opacity-80">{address}</code> in <code>/proofs/campaign-{campaignId}.json</code>.
        </div>
      )}

      {address && claimForUser && (
        <div className="space-y-2">
          <div className="text-sm">Quest #{claimForUser.questId} • Amount (wei): {claimForUser.amount}</div>
          <button className="btn" disabled={isPending || !vaultAddr} onClick={doClaim}>
            {isPending ? "Confirm in wallet…" : "Claim"}
          </button>
          {txHash && <div className="text-xs break-all">tx: {txHash}</div>}
          {receipt && <div className="text-xs">status: {receipt.status}</div>}
        </div>
      )}

      <style jsx>{`
        .input { width: 100%; padding: .6rem .8rem; border-radius: .75rem; background: #1114; border: 1px solid #fff2; }
        .btn   { padding: .6rem .9rem; border-radius: .75rem; background: #10b981; color: white; }
      `}</style>
    </div>
  );
}
