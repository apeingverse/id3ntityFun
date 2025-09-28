"use client";

import React, { useEffect, useState } from "react";
import { initAir, requestAccounts } from "@/app/lib/air";
import { getToken } from "@/app/lib/auth";

export default function LaunchTokenModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [form, setForm] = useState({
    name: "",
    symbol: "",
    decimals: 18,
    supply: "",
  });
  const [creatorAddress, setCreatorAddress] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "";

  // Load AIR wallet address once modal opens
  useEffect(() => {
    if (!open) return;
    (async () => {
      try {
        await initAir();
        const accounts = await requestAccounts();
        if (accounts && accounts.length > 0) {
          setCreatorAddress(accounts[0]);
          console.log("Got AIR account:", accounts[0]);
        } else {
          setCreatorAddress(null);
        }
      } catch (err) {
        console.error("Failed to fetch AIR accounts:", err);
        setCreatorAddress(null);
      }
    })();
  }, [open]);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleLaunch() {
    if (!creatorAddress) {
      setError("Wallet not connected. Please connect your AIR wallet first.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const appToken = getToken();
      if (!appToken) {
        throw new Error("No app token available. Please login first.");
      }

      const url = `${API_BASE}/api/tokens`;
      const resp = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${appToken}`,
        },
        body: JSON.stringify({
          name: form.name,
          symbol: form.symbol,
          creator_address: creatorAddress,
          total_supply_human: Number(form.supply),
        }),
      });

      if (!resp.ok) {
        let errMsg = `Failed to launch token: ${resp.status}`;
        try {
          const errJson = await resp.json();
          if (errJson.detail) errMsg = errJson.detail;
        } catch {
          // ignore parse error
        }
        throw new Error(errMsg);
      }

      const data = (await resp.json()) as {
        token: string;
        vault: string;
        txHashes: Record<string, string>;
      };

      localStorage.setItem("vault", data.vault);
      alert(`Token launched!\nVault: ${data.vault}`);
      onClose();
    } catch (e: unknown) {
      console.error("Launch error:", e);
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="surface-card border-glow p-6 w-full max-w-md">
        <h2 className="text-lg font-semibold mb-4">Launch Your Token</h2>

        <div className="space-y-3">
          <input
            name="name"
            placeholder="Token Name"
            value={form.name}
            onChange={handleChange}
            className="w-full border rounded px-3 py-2 bg-gray-50 dark:bg-gray-800"
          />
          <input
            name="symbol"
            placeholder="Symbol"
            value={form.symbol}
            onChange={handleChange}
            className="w-full border rounded px-3 py-2 bg-gray-50 dark:bg-gray-800"
          />
          <input
            name="decimals"
            type="number"
            placeholder="Decimals"
            value={form.decimals}
            onChange={handleChange}
            className="w-full border rounded px-3 py-2 bg-gray-50 dark:bg-gray-800"
          />
          <input
            name="supply"
            type="number"
            placeholder="Total Supply"
            value={form.supply}
            onChange={handleChange}
            className="w-full border rounded px-3 py-2 bg-gray-50 dark:bg-gray-800"
          />
        </div>

        {creatorAddress ? (
          <p className="mt-2 text-xs text-gray-500 break-all">
            AIR wallet: {creatorAddress}
          </p>
        ) : (
          <p className="mt-2 text-xs text-gray-500">
            Connecting wallet...
          </p>
        )}

        {error && <p className="text-red-600 text-sm mt-2">❌ {error}</p>}

        <div className="mt-4 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded border dark:border-gray-700"
          >
            Cancel
          </button>
          <button
            onClick={handleLaunch}
            disabled={loading || !creatorAddress}
            className="btn-hero-launch disabled:opacity-50"
          >
            {loading ? "Launching…" : "Launch"}
          </button>
        </div>
      </div>
    </div>
  );
}