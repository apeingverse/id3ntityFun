"use client";

import { useState } from "react";
import { initAir, ensureDevnet, requestAccounts, personalSign, sendNativeTx } from "@/app/lib/air";
import { airLogin, air } from "@/app/lib/air";

export default function AirWalletDemo() {
  const [addr, setAddr] = useState<string>("");
  const [tx, setTx] = useState<string>("");
  const [sig, setSig] = useState<string>("");

  async function handleLogin() {
    await initAir();
    // Re-use your existing login flow:
    await airLogin(); // fetches partner JWT from your backend, then air.login({ authToken })
  }

  async function handleAccounts() {
    await initAir();
    const accounts = await requestAccounts();
    setAddr(accounts[0] ?? "");
  }

  async function handleSwitchDevnet() {
    await initAir();
    await ensureDevnet();
    alert("Switched to Moca Devnet (5151)");
  }

  async function handleSign() {
    const signature = await personalSign("Hello from AIR Kit");
    setSig(signature);
  }

  async function handleSendSelfTx() {
    if (!addr) await handleAccounts();
    // send 0 wei; for real transfers, put a hex value (e.g., 1e15 wei => "0x38d7ea4c68000")
    const hash = await sendNativeTx(addr as `0x${string}`, "0x0");
    setTx(hash);
  }

  async function handleSwapUI() {
    // Built-in Swap UI (experimental, Base-only as of docs)
    try {
      const result = await air.showSwapUI();
      console.log("Swap tx:", result.txHash);
    } catch (e) {
      console.error(e);
    }
  }

  async function handleOnRampUI() {
    try {
      await air.showOnRampUI({ displayCurrencyCode: "USD", targetCurrencyCode: "USDC" });
    } catch (e) {
      console.error(e);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2 flex-wrap">
        <button className="px-3 py-1.5 rounded bg-black text-white" onClick={handleLogin}>Login (AIR)</button>
        <button className="px-3 py-1.5 rounded bg-black/80 text-white" onClick={handleAccounts}>Request Accounts</button>
        <button className="px-3 py-1.5 rounded bg-black/70 text-white" onClick={handleSwitchDevnet}>Switch to Devnet</button>
        <button className="px-3 py-1.5 rounded bg-black/60 text-white" onClick={handleSign}>personal_sign</button>
        <button className="px-3 py-1.5 rounded bg-black/50 text-white" onClick={handleSendSelfTx}>Send 0-value tx</button>
      </div>

      <div className="text-sm">
        <div><b>Address:</b> {addr || "—"}</div>
        <div className="break-all"><b>Signature:</b> {sig || "—"}</div>
        <div className="break-all"><b>Tx Hash:</b> {tx || "—"}</div>
      </div>

      <hr className="my-2" />

      <div className="flex gap-2 flex-wrap">
        <button className="px-3 py-1.5 rounded bg-indigo-600 text-white" onClick={handleSwapUI}>Open Swap UI (beta)</button>
        <button className="px-3 py-1.5 rounded bg-indigo-500 text-white" onClick={handleOnRampUI}>Open On-Ramp UI (beta)</button>
      </div>
    </div>
  );
}
