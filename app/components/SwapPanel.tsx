// app/components/SwapPanel.tsx
"use client";

import { useCallback, useMemo, useState } from "react";
import { useAccount, useWalletClient } from "wagmi";
import { BASE_CHAIN_ID, ETH_PLACEHOLDER, USDC_BASE, DECIMALS, toBaseUnits, fromBaseUnits } from "@/app/lib/tokens";

type Side = "ETH_TO_USDC" | "USDC_TO_ETH";

type QuoteRequest = {
  side: Side;
  amount: string;          // human units
  taker: `0x${string}`;    // user wallet address
  slippageBps?: number;    // default 50 (0.50%)
};

type QuoteResponse = {
  // minimal shape we care about
  transaction: {
    to: `0x${string}`;
    data: `0x${string}`;
    value: string;        // hex or decimal string
  };
  fromAmount: string;      // wei string
  toAmount: string;        // wei string (min out respected)
  minToAmount?: string;    // wei string
  issues?: Array<{ code: string; severity: string; message: string }>;
  // If selling an ERC-20, backend may also return a permit2 payload. We'll add later.
};

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "https://api.apeingtest.com";

export default function SwapPanel() {
  const { address, chainId } = useAccount();
  const { data: walletClient } = useWalletClient();

  const [side, setSide] = useState<Side>("ETH_TO_USDC");
  const [amount, setAmount] = useState<string>("0.01");
  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const sellTokenAddr = useMemo(
    () => (side === "ETH_TO_USDC" ? ETH_PLACEHOLDER : USDC_BASE),
    [side]
  );
  const buyTokenAddr = useMemo(
    () => (side === "ETH_TO_USDC" ? USDC_BASE : ETH_PLACEHOLDER),
    [side]
  );

  const parsedAmount = useMemo(() => {
    const dec = DECIMALS[sellTokenAddr] ?? 18;
    try {
      return toBaseUnits(amount, dec);
    } catch {
      return 0n;
    }
  }, [amount, sellTokenAddr]);

  const prettyToAmount = useMemo(() => {
    if (!quote) return "";
    const dec = DECIMALS[buyTokenAddr] ?? 18;
    try {
      return fromBaseUnits(BigInt(quote.toAmount), dec);
    } catch {
      return "";
    }
  }, [quote, buyTokenAddr]);

  const disabled = !address || !walletClient || chainId !== BASE_CHAIN_ID;

  const fetchQuote = useCallback(async () => {
    if (!address) return;
    setLoading(true);
    setMsg(null);
    setQuote(null);
    try {
      const res = await fetch(`${API_BASE}/api/swap/quote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Keep payload minimal; backend will map to CDP fields
        body: JSON.stringify({
          side,
          amount,          // human units (backend converts)
          taker: address,
          slippageBps: 50, // 0.50%
        } satisfies QuoteRequest),
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(`[${res.status}] ${txt}`);
      }
      const data = (await res.json()) as QuoteResponse;

      // Show warnings if any
      if (data.issues && data.issues.length) {
        setMsg(data.issues.map(i => `${i.severity}: ${i.message}`).join("\n"));
      }

      setQuote(data);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : String(e);
      setMsg(message || "Failed to fetch quote");
    } finally {
      setLoading(false);
    }
  }, [address, amount, side]);

  const execute = useCallback(async () => {
    if (!walletClient || !quote || !address) return;
    setSubmitting(true);
    setMsg(null);
    try {
      // NOTE: For USDC -> ETH, a Permit2 signature step may be required.
      // We’ll add that later once your backend returns permit2 EIP-712.
      const valueBigInt =
        quote.transaction.value?.startsWith("0x")
          ? BigInt(quote.transaction.value)
          : BigInt(quote.transaction.value || "0");

      const hash = await walletClient.sendTransaction({
        account: address,
        to: quote.transaction.to,
        data: quote.transaction.data,
        value: valueBigInt,
        chain: walletClient.chain, // should be Base (8453)
      });

      setMsg(`Submitted: ${hash}`);
    } catch (e: unknown) {
      const message =
        e instanceof Error ? e.message : String(e);
      setMsg(message || "Transaction failed");
    } finally {
      setSubmitting(false);
    }
  }, [walletClient, quote, address]);

  const flip = () => {
    setSide((s) => (s === "ETH_TO_USDC" ? "USDC_TO_ETH" : "ETH_TO_USDC"));
    setQuote(null);
    setMsg(null);
  };

  return (
    <div className="bg-[var(--app-card-bg)] border border-[var(--app-card-border)] rounded-xl p-4 space-y-4">
      <h3 className="text-lg font-semibold">Swap (Base)</h3>

      <div className="flex items-center gap-2">
        <select
          value={side}
          onChange={(e) => setSide(e.target.value as Side)}
          className="px-3 py-2 rounded-lg border bg-transparent"
        >
          <option value="ETH_TO_USDC">ETH → USDC</option>
          <option value="USDC_TO_ETH">USDC → ETH</option>
        </select>
        <button
          type="button"
          onClick={flip}
          className="px-3 py-2 rounded-lg border"
          aria-label="Flip direction"
        >
          ⇄
        </button>
      </div>

      <label className="block text-sm">
        Amount ({side === "ETH_TO_USDC" ? "ETH" : "USDC"})
        <input
          type="number"
          min="0"
          step="any"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="mt-1 w-full px-3 py-2 rounded-lg border bg-transparent"
        />
      </label>

      <div className="flex gap-2">
        <button
          onClick={fetchQuote}
          disabled={disabled || loading || parsedAmount <= 0}
          className="px-4 py-2 rounded-lg bg-black text-white disabled:opacity-50"
        >
          {loading ? "Quoting…" : "Get Quote"}
        </button>
        <button
          onClick={execute}
          disabled={disabled || !quote || submitting}
          className="px-4 py-2 rounded-lg border disabled:opacity-50"
        >
          {submitting ? "Submitting…" : "Swap"}
        </button>
      </div>

      {quote && (
        <div className="text-sm space-y-1">
          <div>You’ll receive (est.): <strong>{prettyToAmount} {side === "ETH_TO_USDC" ? "USDC" : "ETH"}</strong></div>
          {quote.minToAmount && (
            <div className="opacity-80">
              Min received: {fromBaseUnits(BigInt(quote.minToAmount), DECIMALS[buyTokenAddr] ?? 18)}
            </div>
          )}
        </div>
      )}

      {chainId !== undefined && chainId !== BASE_CHAIN_ID && (
        <p className="text-sm text-yellow-500">
          Please switch to Base (8453).
        </p>
      )}

      {msg && (
        <pre className="text-xs whitespace-pre-wrap bg-black/5 p-3 rounded">{msg}</pre>
      )}

      {!address && (
        <p className="text-sm opacity-80">
          Connect your wallet (top right) to try swaps.
        </p>
      )}
    </div>
  );
}
