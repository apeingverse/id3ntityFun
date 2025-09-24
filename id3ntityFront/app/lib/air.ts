// frontend/app/lib/air.ts

import { AirService, BUILD_ENV } from '@mocanetwork/airkit';

const partnerId = process.env.NEXT_PUBLIC_AIRKIT_PARTNER_ID!;
const apiBase   = process.env.NEXT_PUBLIC_API_BASE!; // e.g. https://api.apeingtest.com
const envName   = (process.env.NEXT_PUBLIC_AIRKIT_ENV ?? 'sandbox').toLowerCase();

// Construct without `env` — that’s not valid
export const air = new AirService({ partnerId });

export async function initAir() {
  const buildEnv = envName === 'production' ? BUILD_ENV.PRODUCTION : BUILD_ENV.SANDBOX;

  await air.init({
    buildEnv: buildEnv,
    enableLogging: true,
    skipRehydration: false,
  });
}

export async function airLogin() {
  await initAir();

  const resp = await fetch(`${apiBase}/auth/airkit/partner-jwt`, {
    headers: { 'Accept': 'application/json' },
  });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Failed to fetch partner JWT: ${resp.status} ${resp.statusText} - ${text}`);
  }

  const { token } = await resp.json() as { token: string };

  const result = await air.login({ authToken: token });
  return result;
}

// ---- Simple AIR auth change event bus (mirrors app/lib/auth.ts) ----
const AIR_EVENT = 'air-auth-changed';

export function emitAirAuthChange(authed: boolean) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(AIR_EVENT, { detail: { authed } }));
  }
}

export function onAirAuthChange(handler: (authed: boolean) => void) {
  const listener = (e: Event) => {
    const ce = e as CustomEvent<{ authed: boolean }>;
    handler(!!ce.detail?.authed);
  };
  if (typeof window !== 'undefined') {
    window.addEventListener(AIR_EVENT, listener);
  }
  return () => {
    if (typeof window !== 'undefined') {
      window.removeEventListener(AIR_EVENT, listener);
    }
  };
}
