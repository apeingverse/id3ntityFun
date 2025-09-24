// frontend/app/components/AirAuthToggle.tsx
"use client";

import React, { useEffect, useState } from "react";
import { airLogin, initAir, air, emitAirAuthChange } from "@/app/lib/air";
import type { AirLoginResult, AirUserDetails } from "@mocanetwork/airkit";

type Props = { className?: string };

export default function AirAuthToggle({ className = "" }: Props) {
  const [loading, setLoading] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // check session on mount
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await initAir();
        const ok = await air.isLoggedIn;
        if (!mounted) return;
        setLoggedIn(ok);
      } catch (e) {
        console.error("AIR init / session check failed:", e);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const doLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      await initAir();
      const res: AirLoginResult = await airLogin();
      console.log("Login result:", res);

      const info: AirUserDetails = await air.getUserInfo();
      console.log("User info:", info);

      setLoggedIn(true);
      emitAirAuthChange(true);
    } catch (e) {
      console.error("AIR login error:", e);
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  const doLogout = async () => {
    setError(null);
    setLoading(true);
    try {
      await air.logout();
      console.log("AIR logout successful");
      setLoggedIn(false);
      emitAirAuthChange(false);
    } catch (e) {
      console.error("AIR logout error:", e);
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`flex flex-col items-center gap-2 ${className}`}>
      {loggedIn ? (
        <button
          onClick={doLogout}
          disabled={loading}
          className="px-4 py-2 rounded-md bg-red-600 text-white hover:opacity-90 disabled:opacity-50"
        >
          {loading ? "Logging out..." : "Logout of AIR"}
        </button>
      ) : (
        <button
          onClick={doLogin}
          disabled={loading}
          className="px-4 py-2 rounded-md bg-[var(--app-accent)] text-white hover:opacity-90 disabled:opacity-50"
        >
          {loading ? "Logging in..." : "Login with AIR"}
        </button>
      )}

      {error && <p className="text-red-600 text-sm">Error: {error}</p>}
    </div>
  );
}
