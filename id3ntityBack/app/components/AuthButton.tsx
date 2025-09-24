'use client';

import { useAuthenticate, useMiniKit } from '@coinbase/onchainkit/minikit';
import { setToken, clearToken } from '@/app/lib/auth';
import { useRouter } from 'next/navigation';

const API = process.env.NEXT_PUBLIC_API_BASE || 'https://api.apeingtest.com';

// debug helper: pull nonce from SIWE text (optional)
function extractNonceFromSiwe(msg: string): string | null {
  const m = msg.match(/Nonce:\s*([^\s]+)/i);
  return m?.[1] ?? null;
}

type MiniUser = {
  fid?: number;
  username?: string;
  displayName?: string;
  pfpUrl?: string;
};

export default function AuthButton() {
  const { signIn } = useAuthenticate();
  const { context } = useMiniKit();
  const router = useRouter();

  async function handleSignIn() {
    try {
      console.log('[SIWF] starting sign-in…');

      const res = await signIn();
      if (!res) {
        console.warn('[SIWF] user cancelled sign-in');
        return;
      }

      // Only grab what we need
      const { message, signature } = res as unknown as {
        message: string;
        signature: string;
      };

      const nonce = extractNonceFromSiwe(message);
      const u = (context?.user ?? {}) as unknown as MiniUser;

      console.log('[SIWF] message:', message);
      console.log('[SIWF] signature:', signature);
      console.log('[SIWF] nonce (client-extracted):', nonce);
      console.log('[SIWF] context.user:', context?.user);

      const r = await fetch(`${API}/auth/siwf`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          signature,
          fid: u.fid,
          username: u.username,
          display_name: u.displayName,
          pfp_url: u.pfpUrl,
        }),
      });

      const txt = await r.text();
      console.log('[SIWF] /auth/siwf status:', r.status, txt);

      if (!r.ok) throw new Error(`[${r.status}] ${txt}`);

      const data = JSON.parse(txt) as {
        access_token: string;
        fid: number;
        custody_address: string;
      };

      setToken(data.access_token);
      console.log('[SIWF] verified → token saved. FID:', data.fid);

      // Navigate to profile so it immediately picks up the token
      router.push('/profile');
      // router.refresh(); // optional
    } catch (e) {
      console.error('[SIWF] verify failed', e);
      clearToken();
      alert('Sign-in failed. Check console for details.');
    }
  }

  return (
    <button
      onClick={handleSignIn}
      className="px-3 py-2 rounded-lg bg-black text-white text-sm"
    >
      Sign in with Farcaster
    </button>
  );
}
