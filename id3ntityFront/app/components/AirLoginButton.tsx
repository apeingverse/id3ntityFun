"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import React, { useEffect, useMemo, useState } from "react";
import { airLogin, initAir, air, onAirAuthChange } from "@/app/lib/air";
import type { AirLoginResult, AirUserDetails } from "@mocanetwork/airkit";  // import SDK types
import Link from "next/link";
import { useRouter } from "next/navigation";
import { setToken } from "@/app/lib/auth";

type Props = {
  compact?: boolean;
  className?: string;
};

export default function AirLoginButton({ compact = false, className = "" }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [userInfo, setUserInfo] = useState<AirUserDetails | null>(null);
  const [loginResult, setLoginResult] = useState<AirLoginResult | null>(null);
  const [loggedIn, setLoggedIn] = useState<boolean>(false);

  const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "https://api.id3ntity.fun";

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await initAir();
        const ok = await air.isLoggedIn;
        if (!mounted) return;
        setLoggedIn(ok);
        if (ok) {
          try {
            const info: AirUserDetails = await air.getUserInfo();
            if (mounted) setUserInfo(info);
          } catch {}
        }
      } catch {}
    })();
    const off = onAirAuthChange((authed) => {
      setLoggedIn(authed);
      if (!authed) {
        setUserInfo(null);
        setLoginResult(null);
      }
    });
    return () => { mounted = false; off(); };
  }, []);

  const handleClick = async () => {
    setError(null);
    setLoading(true);
    try {
      await initAir();
      console.log("AIR SDK initialized");

      const result: AirLoginResult = await airLogin();
      console.log("Login result:", result);
      setLoginResult(result);

      const info: AirUserDetails = await air.getUserInfo();
      console.log("User info:", info);
      setUserInfo(info);
      setLoggedIn(true);
      try {
        // Persist AIR info locally (optional)
        if (typeof window !== "undefined") {
          window.localStorage.setItem(
            "air:lastUser",
            JSON.stringify({ id: result.id, abstractAccountAddress: result.abstractAccountAddress, email: (info as any)?.email ?? null })
          );
        }

        // Single backend login using AIR token → receives our JWT and cookie
        const loginResp = await fetch(`${API_BASE}/auth/login`, {
          method: "POST",
          headers: { Authorization: `Bearer ${result.token}` },
          credentials: "include",
        });
        const loginJson = await loginResp.json().catch(async () => ({ token: await loginResp.text() }));
        const appJwt: string | undefined = typeof loginJson?.token === "string" ? loginJson.token : (typeof loginJson === "string" ? loginJson : undefined);
        if (appJwt && appJwt.length > 10) {
          setToken(appJwt);
        }

        // Touch /auth/me to warm session (cookie or header)
        try {
          await fetch(`${API_BASE}/auth/me`, {
            headers: appJwt ? { Authorization: `Bearer ${appJwt}` } : {},
            credentials: "include",
            cache: "no-store",
          });
        } catch {}
      } catch {
        console.error("Post AIR login bootstrap failed");
      }
      if (compact) {
        router.push("/profile");
      }
    } catch (err) {
      console.error("Air Login Error:", err);
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError(String(err));
      }
    } finally {
      setLoading(false);
    }
  };

  const label = useMemo(() => {
    if (loading) return "Logging in...";
    if (userInfo) return "Logged in";
    return "Login with AIR Kit";
  }, [loading, userInfo]);

  if (compact) {
    if (loggedIn) {
      return (
        <Link href="/profile" className={`px-3 py-1.5 rounded-md bg-[var(--app-accent)] text-white hover:opacity-90 text-xs ${className}`}>
          Profile
        </Link>
      );
    }
    return (
      <button
        onClick={handleClick}
        disabled={loading}
        className={`px-3 py-1.5 rounded-md bg-[var(--app-accent)] text-white hover:opacity-90 disabled:opacity-50 text-xs ${className}`}
      >
        {label}
      </button>
    );
  }

  return (
    <div className={`flex flex-col items-center justify-center p-4 ${className}`}>
      <button
        onClick={handleClick}
        disabled={loading}
        className="px-4 py-2 rounded-md bg-[var(--app-accent)] text-white hover:opacity-90 disabled:opacity-50"
      >
        {label}
      </button>

      {error && (
        <p className="mt-2 text-red-600">Error: {error}</p>
      )}

      {loginResult && (
        <pre className="mt-2 text-sm bg-gray-100 p-2 rounded">
          {JSON.stringify(loginResult, null, 2)}
        </pre>
      )}

      {userInfo && (
        <pre className="mt-2 text-sm bg-gray-100 p-2 rounded">
          {JSON.stringify(userInfo, null, 2)}
        </pre>
      )}
    </div>
  );
}
