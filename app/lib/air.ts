// frontend/app/lib/air.ts

import { AirService, BUILD_ENV } from "@mocanetwork/airkit";

const partnerId = process.env.NEXT_PUBLIC_AIRKIT_PARTNER_ID!;
const apiBase = process.env.NEXT_PUBLIC_API_BASE!; // e.g. https://api.id3ntity.fun
const envName = (process.env.NEXT_PUBLIC_AIRKIT_ENV ?? "sandbox").toLowerCase();

export const air = new AirService({ partnerId });

export async function initAir() {
  const buildEnv =
    envName === "production" ? BUILD_ENV.PRODUCTION : BUILD_ENV.SANDBOX;
  await air.init({
    buildEnv,
    enableLogging: true,
    skipRehydration: false,
  });
}

export async function airLogin() {
  await initAir();
  const resp = await fetch(`${apiBase}/auth/airkit/partner-jwt`, {
    headers: { Accept: "application/json" },
  });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(
      `Failed to fetch partner JWT: ${resp.status} ${resp.statusText} - ${text}`
    );
  }
  const { token } = (await resp.json()) as { token: string };
  return air.login({ authToken: token });
}

// ---- Auth change event bus ----
const AIR_EVENT = "air-auth-changed";

export function emitAirAuthChange(authed: boolean) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(AIR_EVENT, { detail: { authed } }));
  }
}

export function onAirAuthChange(handler: (authed: boolean) => void) {
  const listener = (e: Event) => {
    const ce = e as CustomEvent<{ authed: boolean }>;
    handler(!!ce.detail?.authed);
  };
  if (typeof window !== "undefined") {
    window.addEventListener(AIR_EVENT, listener);
  }
  return () => {
    if (typeof window !== "undefined") {
      window.removeEventListener(AIR_EVENT, listener);
    }
  };
}

// ============================================================================
// Wallet helpers (EIP-1193 provider + common calls)
// ============================================================================

type EIP1193Provider = {
  request: (args: {
    method: string;
    params?: unknown[] | Record<string, unknown>;
  }) => Promise<unknown>;
  on?: (
    event:
      | "accountsChanged"
      | "chainChanged"
      | "connect"
      | "disconnect"
      | "message",
    listener: (...a: unknown[]) => void
  ) => void;
  removeListener?: (
    event:
      | "accountsChanged"
      | "chainChanged"
      | "connect"
      | "disconnect"
      | "message",
    listener: (...a: unknown[]) => void
  ) => void;
};

export function getAirProvider(): EIP1193Provider {
  return air.getProvider() as unknown as EIP1193Provider;
}

export async function preloadWallet() {
  await initAir();
  await air.preloadWallet();
}

export async function ensureDevnet() {
  await initAir();
  const provider = getAirProvider();

  const current = (await provider.request({
    method: "eth_chainId",
  })) as string;
  if (current?.toLowerCase() === "0x141f") return;

  await provider.request({
    method: "wallet_switchEthereumChain",
    params: [{ chainId: "0x141f" }], // Moca Devnet
  });
}

export async function requestAccounts(): Promise<string[]> {
  await initAir();
  const provider = getAirProvider();
  return (await provider.request({
    method: "eth_requestAccounts",
  })) as string[];
}

export async function personalSign(
  message: string,
  address?: string
): Promise<string> {
  await initAir();
  const provider = getAirProvider();

  const accounts = (await provider.request({
    method: "eth_accounts",
  })) as string[];
  const signer = address ?? accounts?.[0];
  if (!signer) throw new Error("No account available to sign.");

  return (await provider.request({
    method: "personal_sign",
    params: [message, signer],
  })) as string;
}

export async function sendNativeTx(
  to: string,
  valueEth: string
): Promise<string> {
  await initAir();
  await ensureDevnet();

  const provider = getAirProvider();
  const [from] = (await provider.request({
    method: "eth_requestAccounts",
  })) as string[];

  const [intPart, frac = ""] = valueEth.split(".");
  const wei =
    BigInt(intPart || "0") * 10n ** 18n +
    BigInt((frac + "0".repeat(18)).slice(0, 18) || "0");

  return (await provider.request({
    method: "eth_sendTransaction",
    params: [{ from, to, value: "0x" + wei.toString(16) }],
  })) as string;
}

// ============================================================================
// Built-in UI helpers (only valid in production env)
// ============================================================================

export async function showOnRampUI() {
  await initAir();
  if (envName !== "production") {
    throw new Error("On-Ramp UI only works in production environment.");
  }
  return air.showOnRampUI({
    displayCurrencyCode: "USD",
    targetCurrencyCode: "USDC",
  });
}

export async function showSwapUI() {
  await initAir();
  if (envName !== "production") {
    throw new Error("Swap UI only works in production environment.");
  }
  return air.showSwapUI();
}
