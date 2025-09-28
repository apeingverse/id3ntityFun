"use client";

import { useState } from "react";
import { initAir, requestAccounts } from "@/app/lib/air";

type Props = {
  id: string; // campaignId
};

export default function ApeingLikeCampaign({ id }: Props) {
  const [liked, setLiked] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const likeUrl =
    "https://x.com/Moca_Network/status/1937863125774270765";

  async function handleVerify() {
    setVerifying(true);
    setError(null);

    try {
      // 🔹 Ensure AirKit is ready
      await initAir();

      // 🔹 Get wallet address from AirKit
      const accounts = await requestAccounts();
      if (!accounts || accounts.length === 0) {
        throw new Error("No AIR wallet connected.");
      }
      const account = accounts[0];

      // 🔹 Vault from localStorage (set during token launch)
      const vault = localStorage.getItem("vault");
      if (!vault) throw new Error("No vault found in storage.");

      // 🔹 Call backend API
      const resp = await fetch("/api/eligibles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vault,
          campaignId: Number(id),
          entries: [
            {
              account,
              amount: 100,
            },
          ],
        }),
      });

      if (!resp.ok) {
        const err = await resp.json();
        throw new Error(err.detail?.[0]?.msg || "Verification failed");
      }

      setVerified(true);
    } catch (e: unknown) {
      console.error("Verification error:", e);
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div className="surface-card border-glow p-4 transition hover:shadow-lg">
      {/* Header */}
      <div className="text-sm text-gray-500 flex justify-between">
        <span>Apeing</span>
      </div>

      {/* Title + description */}
      <h2 className="text-lg font-semibold mt-1">Apeing Like</h2>
      <p className="text-sm text-gray-700">Like post</p>

      {/* Actions */}
      <div className="flex gap-3 mt-2">
        {!liked ? (
          <a
            href={likeUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setLiked(true)}
            className="text-[var(--app-accent)] text-sm underline"
          >
            Like
          </a>
        ) : !verified ? (
          <button
            onClick={handleVerify}
            disabled={verifying}
            className="text-[var(--app-accent)] text-sm underline disabled:opacity-50"
          >
            {verifying ? "Verifying…" : "Verify"}
          </button>
        ) : (
          <span className="text-green-600 text-sm">✅ Verified</span>
        )}
      </div>

      {/* Error message */}
      {error && (
        <p className="text-red-600 text-xs mt-2">❌ {error}</p>
      )}
    </div>
  );
}