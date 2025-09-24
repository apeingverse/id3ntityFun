'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getToken, onAuthChange, authHeader, clearToken } from '@/app/lib/auth';
import ConnectXButton, { startXLogin } from '@/app/components/ConnectXButton';
import AirAuthToggle from '@/app/components/AirAuthToggle';
import { air, initAir } from '@/app/lib/air';

type MeResponse = {
  fid: number;
  custody_address: string;
  username?: string | null;
  display_name?: string | null;
  pfp_url?: string | null;
};

type AirProfileInfo = {
  id?: string;
  displayName?: string;
  handle?: string;
  abstractAccountAddress?: string;
  avatarUrl?: string;
  picture?: string;
};

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? 'https://api.apeingtest.com';

export default function ProfilePage() {
  const router = useRouter();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [airInfo, setAirInfo] = useState<AirProfileInfo | null>(null);

  const fetchMe = useCallback(async () => {
    setLoading(true);
    setErrMsg(null);
    setMe(null);

    const token = getToken();
    console.log('[Profile] token present?', Boolean(token));

    if (!token) {
      // Try AIR fallback
      try {
        await initAir();
        const ok = await air.isLoggedIn;
        if (ok) {
          try {
            const info = (await air.getUserInfo()) as unknown as AirProfileInfo;
            setAirInfo(info);
            setErrMsg(null);
          } catch {
            setErrMsg('Unable to fetch AIR profile.');
          } finally {
            setLoading(false);
          }
          return;
        }
      } catch {}
      setErrMsg('You need to sign in.');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/auth/me`, {
        headers: { ...authHeader() },
        cache: 'no-store',
      });

      const text = await res.text();
      console.log('[Profile] /auth/me status:', res.status, text);

      if (!res.ok) {
        // Fall back to AIR if available
        try {
          await initAir();
          const ok = await air.isLoggedIn;
          if (ok) {
            try {
              const info = (await air.getUserInfo()) as unknown as AirProfileInfo;
              setAirInfo(info);
              setErrMsg(null);
            } catch {
              setErrMsg(`Auth check failed (${res.status}).`);
            } finally {
              setLoading(false);
            }
            return;
          }
        } catch {}
        setErrMsg(`Auth check failed (${res.status}). ${text || ''}`.trim());
        setLoading(false);
        return;
      }

      const data: MeResponse = JSON.parse(text);
      setMe(data);
    } catch (e) {
      setErrMsg(`Unexpected error: ${(e as Error).message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMe();
    const off = onAuthChange(() => fetchMe());
    return off;
  }, [fetchMe]);

  function handleDisconnect() {
    clearToken();      // clears localStorage + emits auth-changed
    setMe(null);
    setErrMsg('You need to sign in.');
    router.push('/');  // take them back to Home
  }

  if (loading) {
    return (
      <div className="w-full max-w-md mx-auto px-4 py-6">
        <p className="text-sm text-zinc-400">Loading profile…</p>
      </div>
    );
  }

  if (errMsg && !airInfo && !me) {
    return (
      <div className="w-full max-w-md mx-auto px-4 py-6">
        <p className="text-sm text-red-600 mb-3">{errMsg ?? 'You need to sign in.'}</p>
        <Link
          href="/"
          className="inline-block px-4 py-2 rounded-lg bg-black text-white text-sm"
        >
          Go to Home &amp; Sign In
        </Link>
      </div>
    );
  }

  // Render AIR-only profile if app token not present
  if (!me && airInfo) {
    const name = airInfo.displayName || airInfo.handle || 'AIR User';
    const idText = airInfo.id || airInfo.abstractAccountAddress || '—';
    const avatar = airInfo.avatarUrl || airInfo.picture || null;
    return (
      <div className="w-full max-w-3xl mx-auto px-4 py-6 space-y-6">
        <div className="flex items-start gap-5">
          <div className="relative h-28 w-28 overflow-hidden rounded-2xl bg-gray-200">
            {avatar ? (
              <Image src={avatar} alt={name} fill sizes="112px" style={{ objectFit: 'cover' }} />
            ) : null}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-2xl font-semibold truncate">{name}</div>
            <div className="text-sm text-zinc-400 truncate">{idText}</div>
            <div className="mt-3 flex items-center gap-3">
              <ConnectXButton />
            </div>
          </div>
        </div>

        <section>
          <h2 className="text-base font-semibold mb-3">Joined Campaigns</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={`joined-air-${i}`} className="rounded-xl border border-black/10 dark:border-white/10 p-4">
                <div className="text-sm opacity-80">Joined Campaign {i + 1}</div>
                <div className="text-xs opacity-60">Details TBD</div>
              </div>
            ))}
          </div>
        </section>

        <div className="pt-2">
          <AirAuthToggle />
        </div>
      </div>
    );
  }

  return (
    // At this point, `me` must be available (non-null). Add a safety guard for TS.
    me ? (
    <div className="w-full max-w-3xl mx-auto px-4 py-6 space-y-6">
      {/* Profile header */}
      <div className="flex items-start gap-5">
        <div className="relative h-28 w-28 overflow-hidden rounded-2xl bg-gray-200">
          <Image
            src={me.pfp_url || '/avatar-placeholder.png'}
            alt={me.username ? `@${me.username}` : 'Avatar'}
            fill
            sizes="112px"
            style={{ objectFit: 'cover' }}
            priority
          />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-2xl font-semibold truncate">
            {me.display_name || (me.username ? `@${me.username}` : `FID ${me.fid}`)}
          </div>
          <div className="text-sm text-zinc-400 truncate">
            {me.username ? `@${me.username}` : `FID ${me.fid}`}
          </div>
          <div className="mt-3 flex items-center gap-3">
            <ConnectXButton onClick={() => startXLogin()} />
            <ConnectXButton onClick={() => startXLogin()} />
            <button
              onClick={handleDisconnect}
              className="px-3 py-1.5 rounded-md border border-black/10 dark:border-white/10 text-xs"
            >
              Disconnect
            </button>
          </div>
        </div>
      </div>

      {/* Farcaster basics */}
      <div className="rounded-xl border border-black/10 dark:border-white/10 p-4 text-sm">
        <div className="mb-2 font-medium">Your Farcaster</div>
        <div className="grid grid-cols-3 gap-y-1">
          <div className="text-zinc-400">FID</div>
          <div className="col-span-2 font-mono">{me.fid}</div>

          <div className="text-zinc-400">Custody</div>
          <div className="col-span-2 font-mono break-all">{me.custody_address}</div>
        </div>
      </div>

      {/* Joined Campaigns */}
      <section>
        <h2 className="text-base font-semibold mb-3">Joined Campaigns</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={`joined-${i}`} className="rounded-xl border border-black/10 dark:border-white/10 p-4">
              <div className="text-sm opacity-80">Joined Campaign {i + 1}</div>
              <div className="text-xs opacity-60">Details TBD</div>
            </div>
          ))}
        </div>
      </section>

      {/* Listed Campaigns */}
      <section>
        <h2 className="text-base font-semibold mb-3">Listed Campaigns</h2>
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={`listed-${i}`} className="rounded-xl border border-black/10 dark:border-white/10 p-4">
              <div className="text-lg font-semibold mb-1">Campaign Title {i + 1}</div>
              <div className="text-sm opacity-80">Short description for this campaign goes here.</div>
            </div>
          ))}
        </div>
      </section>

      {/* AIR Auth toggle at bottom */}
      <div className="pt-2">
        <AirAuthToggle />
      </div>
    </div>
    ) : null
  );
}
