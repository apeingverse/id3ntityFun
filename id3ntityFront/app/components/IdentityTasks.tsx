"use client";

import { useState } from "react";
import { startXLogin } from "./ConnectXButton";
import AirLoginButton from "./AirLoginButton";
import { initAir, requestAccounts, air } from "@/app/lib/air";

// icons
function PlusIcon({ className = "" }) {
  return <span className={`font-bold ${className}`}>＋</span>;
}
function CheckIcon({ className = "" }) {
  return <span className={`text-green-600 font-bold ${className}`}>✔</span>;
}

export default function IdentityTasks() {
  const [xConnected, setXConnected] = useState(false);
  const [walletProvided, setWalletProvided] = useState(false);
  const [credentialsDone, setCredentialsDone] = useState(false);
  const [airConnected, setAirConnected] = useState(false);

  const API_BASE =
    process.env.NEXT_PUBLIC_API_BASE || "https://api.id3ntity.fun";
  const PROGRAM_ID = process.env.NEXT_PUBLIC_AIRKIT_PROGRAM_ID!;

  // --- Handlers ---
  const handleConnectX = () => {
    startXLogin();
    setXConnected(true); // ideally confirmed via backend
  };

  const handleProvideWallet = async () => {
    try {
      const accounts = await requestAccounts();
      console.log("Wallet connected:", accounts[0]);
      setWalletProvided(true);
    } catch (err) {
      console.error("Wallet connect error:", err);
    }
  };

  const handleDoCredentials = async () => {
    try {
      await initAir();
      const resp = await fetch(`${API_BASE}/auth/airkit/partner-jwt`, {
        headers: { Accept: "application/json" },
      });
      if (!resp.ok) throw new Error(`Failed partner-jwt: ${resp.status}`);
      const { token } = (await resp.json()) as { token: string };

      const result = await air.verifyCredential({
        authToken: token,
        programId: PROGRAM_ID,
        redirectUrl: window.location.origin + "/profile",
      });

      console.log("Credential result:", result);
      if (result.status === "Compliant") {
        setCredentialsDone(true);
      } else {
        console.warn("Credential not compliant:", result.status);
      }
    } catch (err) {
      console.error("Credential check failed:", err);
    }
  };

  const handleAirConnected = () => {
    setAirConnected(true);
  };

  // --- Reusable task button ---
  const TaskButton = ({
    label,
    onClick,
    done,
  }: {
    label: string;
    onClick: () => void;
    done: boolean;
  }) => (
    <button
      onClick={onClick}
      className={`group relative overflow-hidden flex justify-between items-center w-full px-4 py-3 rounded-md text-sm transition
        ${done ? "bg-green-100 dark:bg-emerald-900/20 border border-emerald-500/50 text-emerald-700 dark:text-emerald-300" : "surface-card border-glow"}`}
    >
      <span className="relative z-10">{label}</span>
      <span className="relative z-10">{done ? <CheckIcon /> : <PlusIcon />}</span>
      <span aria-hidden className="pointer-events-none absolute inset-0 -translate-x-[120%] group-hover:translate-x-[120%] transition-transform duration-700 ease-out bg-gradient-to-r from-transparent via-white/20 to-transparent" />
    </button>
  );

  return (
    <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
      {/* Row 1 */}
      <TaskButton label="Connect X" onClick={handleConnectX} done={xConnected} />
      <TaskButton
        label="Provide Wallet"
        onClick={handleProvideWallet}
        done={walletProvided}
      />

      {/* Row 2 */}
      <TaskButton
        label="Do Credentials"
        onClick={handleDoCredentials}
        done={credentialsDone}
      />

      {airConnected ? (
        <TaskButton label="Connect AIR" onClick={() => {}} done={true} />
      ) : (
        <AirLoginButton
          className="w-full"
          compact
          onSuccess={handleAirConnected} // ✅ extended prop
        />
      )}
    </div>
  );
}