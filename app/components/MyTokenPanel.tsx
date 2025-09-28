"use client";

import { useEffect, useState } from "react";
import LaunchTokenModal from "./LaunchTokenModal";
import { getToken } from "@/app/lib/auth";

type TokenMe = {
  id: string;
  name: string;
  symbol: string;
  creator_address: string;
  total_supply_human: string;
  token_address: string;
  vault_address: string;
  tx_hashes: Record<string, string>;
};

export default function MyTokenPanel() {
  const [tokenInfo, setTokenInfo] = useState<TokenMe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showLaunch, setShowLaunch] = useState(false);

  const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "";

  useEffect(() => {
    fetchTokenMe();
  }, []);

  async function fetchTokenMe() {
    setLoading(true);
    setError(null);

    try {
      const appToken = getToken();
      if (!appToken) {
        throw new Error("No app token");
      }
      const resp = await fetch(`${API_BASE}/api/tokens/me`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${appToken}`,
        },
      });

      if (resp.status === 404) {
        // no token yet
        setTokenInfo(null);
        setShowLaunch(true);
        setLoading(false);
        return;
      }
      if (!resp.ok) {
        const txt = await resp.text();
        throw new Error(`Error fetching token: ${resp.status} ${txt}`);
      }

      const info = (await resp.json()) as TokenMe;
      setTokenInfo(info);
    } catch (e: unknown) {
      console.error("fetchTokenMe error:", e);
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-gray-500">Loading token info…</p>;
  }

  if (error) {
    return <p className="text-sm text-red-600">Error: {error}</p>;
  }

  if (!tokenInfo) {
    // show launch interface
    return (
      <div>
        <p>You don’t have a token yet.</p>
        <button
          onClick={() => setShowLaunch(true)}
          className="px-4 py-2 rounded bg-black text-white"
        >
          Launch Token
        </button>
        <LaunchTokenModal
          open={showLaunch}
          onClose={() => {
            setShowLaunch(false);
            fetchTokenMe(); // after closing, re-check if token created
          }}
        />
      </div>
    );
  }

  // we have token info
  return (
    <div className="p-4 border rounded-lg bg-white dark:bg-gray-800">
      <h3 className="text-lg font-semibold mb-2">Your Token</h3>
      <div className="space-y-1 text-sm">
        <div>
          <strong>Name:</strong> {tokenInfo.name}
        </div>
        <div>
          <strong>Symbol:</strong>{" "}
          <span className="text-gray-500">{tokenInfo.symbol}</span>
        </div>
        <div>
          <strong>Total Supply:</strong> {tokenInfo.total_supply_human}
        </div>
        <div>
          <strong>Token Contract:</strong>{" "}
          <button
            onClick={() => {
              navigator.clipboard.writeText(tokenInfo.token_address);
              alert("Copied to clipboard");
            }}
            className="underline text-blue-600 hover:text-blue-800"
          >
            {tokenInfo.token_address}
          </button>
        </div>
        <div>
          <strong>Vault Address:</strong> {tokenInfo.vault_address}
        </div>
      </div>

      {/* Transaction hashes */}
      <div className="mt-4">
        <h4 className="font-medium">Transaction History</h4>
        <ul className="list-disc pl-5 space-y-1 text-sm">
          {Object.entries(tokenInfo.tx_hashes).map(([label, hash]) => (
            <li key={label}>
              <strong>{label}:</strong>{" "}
              <a
                href={`https://devnet-scan.mocachain.org/tx/${hash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline"
              >
                {hash}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}