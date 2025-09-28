// frontend/app/components/AirAuthToggle.tsx
"use client";

import React, { useEffect, useState } from "react";
import { airLogin, initAir, air, emitAirAuthChange } from "@/app/lib/air";
import { setToken, clearToken } from "@/app/lib/auth";
/* eslint-disable @typescript-eslint/no-explicit-any */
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

      // Backend login with AIR token (stores cookie + returns jwt)
      const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "https://api.id3ntity.fun";
      try {
        const resp = await fetch(`${API_BASE}/auth/login`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${res.token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ id: res.id, email: (info as any)?.email ?? "" }),
          credentials: "include",
        });
        const json = await resp.json().catch(async () => ({ token: await resp.text() }));
        const appJwt: string | undefined = typeof json?.token === "string" ? json.token : (typeof json === "string" ? json : undefined);
        if (appJwt && appJwt.length > 10) setToken(appJwt);
        // Warm session
        try { await fetch(`${API_BASE}/auth/me`, { credentials: "include", cache: "no-store", headers: appJwt ? { Authorization: `Bearer ${appJwt}` } : {} }); } catch {}
      } catch (err) {
        console.error("AIR Toggle backend login failed", err);
      }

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
      clearToken();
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
