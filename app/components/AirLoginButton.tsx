"use client";

import React, { useEffect, useMemo, useState } from "react";
import { airLogin, initAir, air, onAirAuthChange } from "@/app/lib/air";
import type { AirLoginResult, AirUserDetails } from "@mocanetwork/airkit";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { setToken } from "@/app/lib/auth";

type Props = {
  compact?: boolean;
  className?: string;
  onSuccess?: () => void; // ✅ new prop for IdentityTasks integration
};

type LoginResponse = { token?: string } | string;

export default function AirLoginButton({
  compact = false,
  className = "",
  onSuccess,
}: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userInfo, setUserInfo] = useState<AirUserDetails | null>(null);
  const [loginResult, setLoginResult] = useState<AirLoginResult | null>(null);
  const [loggedIn, setLoggedIn] = useState(false);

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
          const info: AirUserDetails = await air.getUserInfo();
          if (mounted) setUserInfo(info);
        }
      } catch (err) {
        console.error("initAir in useEffect error:", err);
      }
    })();
    const off = onAirAuthChange((authed) => {
      setLoggedIn(authed);
      if (!authed) {
        setUserInfo(null);
        setLoginResult(null);
      }
    });
    return () => {
      mounted = false;
      off();
    };
  }, []);

  function extractEmail(info: AirUserDetails): string {
    const maybe = info as unknown as { user?: { email?: string } };
    return maybe.user?.email ?? "";
  }

  const handleClick = async () => {
    setError(null);
    setLoading(true);

    try {
      await initAir();
      console.log("⭐ AIR SDK initialized");

      const result: AirLoginResult = await airLogin();
      console.log("📦 Login result:", result);
      setLoginResult(result);

      const info: AirUserDetails = await air.getUserInfo();
      console.log("🔍 User info:", info);
      setUserInfo(info);
      setLoggedIn(true);

      const email = extractEmail(info);
      const loginBody = { id: result.id, email };

      const loginResp = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${result.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(loginBody),
        credentials: "include",
      });

      console.log("🔁 /auth/login status:", loginResp.status);
      const respText = await loginResp.text();

      let loginJson: LoginResponse;
      try {
        loginJson = JSON.parse(respText) as { token?: string };
      } catch {
        loginJson = respText;
      }

      const appJwt =
        typeof loginJson === "object" && "token" in loginJson && typeof loginJson.token === "string"
          ? loginJson.token
          : typeof loginJson === "string"
          ? loginJson
          : undefined;

      if (appJwt && appJwt.length > 10) {
        console.log("✅ Received app JWT:", appJwt);
        setToken(appJwt);

        // 🔔 notify parent if provided
        if (onSuccess) {
          onSuccess();
        }
      } else {
        console.warn("⚠️ No valid token from login response");
      }

      try {
        const meResp = await fetch(`${API_BASE}/auth/me`, {
          headers: appJwt ? { Authorization: `Bearer ${appJwt}` } : {},
          credentials: "include",
          cache: "no-store",
        });
        console.log("/auth/me warmed, status:", meResp.status);
      } catch (err) {
        console.error("Error warming /auth/me:", err);
      }

      if (compact) {
        router.push("/profile");
      }
    } catch (err) {
      console.error("🎯 Air Login Error:", err);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  const label = useMemo(() => {
    if (loading) return "Working…";
    if (userInfo) return "Logged in";
    return "Login with AIR Kit";
  }, [loading, userInfo]);

  if (compact) {
    if (loggedIn) {
      return (
        <Link
          href="/profile"
          className={`group relative overflow-hidden px-3 py-1.5 rounded-md bg-[var(--app-accent)] text-white text-xs transition shadow-sm hover:shadow-[0_0_18px_var(--glow-color)] focus:outline-none focus:ring-2 focus:ring-[var(--app-accent)] ${className}`}
        >
          <span className="relative z-10">Profile</span>
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 -translate-x-[120%] group-hover:translate-x-[120%] transition-transform duration-700 ease-out bg-gradient-to-r from-transparent via-white/30 to-transparent"
          />
        </Link>
      );
    }
    return (
      <button
        onClick={handleClick}
        disabled={loading}
        className={`group relative overflow-hidden flex items-center gap-1 px-3 py-1.5 rounded-md bg-[var(--app-accent)] text-white disabled:opacity-50 text-xs transition shadow-sm hover:shadow-[0_0_18px_var(--glow-color)] focus:outline-none focus:ring-2 focus:ring-[var(--app-accent)] ${className}`}
      >
        {loading ? (
          <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden>
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3"></circle>
            <path className="opacity-90" d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="3"></path>
          </svg>
        ) : null}
        <span className="relative z-10">{label}</span>
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 -translate-x-[120%] group-hover:translate-x-[120%] transition-transform duration-700 ease-out bg-gradient-to-r from-transparent via-white/30 to-transparent"
        />
      </button>
    );
  }

  return (
    <div className={`flex flex-col items-center justify-center p-4 ${className}`}>
      <button
        onClick={handleClick}
        disabled={loading}
        className="group relative overflow-hidden flex items-center gap-2 px-4 py-2 rounded-md bg-[var(--app-accent)] text-white disabled:opacity-50 transition shadow-sm hover:shadow-[0_0_24px_var(--glow-color)] focus:outline-none focus:ring-2 focus:ring-[var(--app-accent)]"
      >
        {loading ? (
          <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden>
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3"></circle>
            <path className="opacity-90" d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="3"></path>
          </svg>
        ) : null}
        <span className="relative z-10">{label}</span>
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 -translate-x-[120%] group-hover:translate-x-[120%] transition-transform duration-700 ease-out bg-gradient-to-r from-transparent via-white/30 to-transparent"
        />
      </button>

      {error && <p className="mt-2 text-red-600">Error: {error}</p>}

      {loginResult && (
        <pre className="mt-2 text-sm bg-gray-100 p-2 rounded overflow-auto max-w-full">
          {JSON.stringify(loginResult, null, 2)}
        </pre>
      )}
      {userInfo && (
        <pre className="mt-2 text-sm bg-gray-100 p-2 rounded overflow-auto max-w-full">
          {JSON.stringify(userInfo, null, 2)}
        </pre>
      )}
    </div>
  );
}