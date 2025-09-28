'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  getToken,
  onAuthChange,
  authHeader,
  clearToken,
} from '@/app/lib/auth';
import ConnectXButton, { startXLogin } from '@/app/components/ConnectXButton';
import AirAuthToggle from '@/app/components/AirAuthToggle';
import { air, initAir } from '@/app/lib/air';
import AirWalletDemo from '@/app/components/AirWalletDemo';
import CampaignsSection from '@/app/components/CampaignsSection';
import IdentityTasks from '@/app/components/IdentityTasks';
import MyTokenPanel from '@/app/components/MyTokenPanel';
import LaunchTokenModal from '@/app/components/LaunchTokenModal';

type MeResponse = {
  email: string;
  username: string | null;
  profile_photo_url: string | null;
};

type AirProfileInfo = {
  id?: string;
  displayName?: string;
  handle?: string;
  abstractAccountAddress?: string;
  avatarUrl?: string;
  picture?: string;
};

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? 'https://api.id3ntity.fun';

export default function ProfilePage() {
  const router = useRouter();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [airInfo, setAirInfo] = useState<AirProfileInfo | null>(null);

  // This state tracks whether user has a token (fetched)
  const [hasToken, setHasToken] = useState<boolean | null>(null);

  const [showLaunchModal, setShowLaunchModal] = useState(false);

  const fetchMe = useCallback(async () => {
    setLoading(true);
    setErrMsg(null);
    setMe(null);
    setHasToken(null);

    const appToken = getToken();
    if (!appToken) {
      // fallback to AIR-only if no app token
      try {
        await initAir();
        const ok = await air.isLoggedIn;
        if (ok) {
          const info = (await air.getUserInfo()) as unknown as AirProfileInfo;
          setAirInfo(info);
        } else {
          setErrMsg('You need to sign in.');
        }
      } catch (e) {
        console.error('Error during AIR fallback:', e);
        setErrMsg('You need to sign in.');
      } finally {
        setLoading(false);
      }
      return;
    }

    // fetch /auth/me
    try {
      const res = await fetch(`${API_BASE}/auth/me`, {
        headers: { ...authHeader() },
        cache: 'no-store',
      });
      const text = await res.text();

      if (!res.ok) {
        // fallback to AIR maybe
        await initAir();
        const ok = await air.isLoggedIn;
        if (ok) {
          const info = (await air.getUserInfo()) as unknown as AirProfileInfo;
          setAirInfo(info);
        }
        setErrMsg(`Auth check failed (${res.status}). ${text || ''}`.trim());
        setLoading(false);
        return;
      }

      const data: MeResponse = JSON.parse(text);
      setMe(data);
    } catch (e) {
      console.error('Unexpected error fetching me:', e);
      setErrMsg(`Unexpected error: ${(e as Error).message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  const checkTokenMe = useCallback(async () => {
    const appToken = getToken();
    if (!appToken) {
      setHasToken(false);
      return;
    }
    try {
      const resp = await fetch(`${API_BASE}/api/tokens/me`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${appToken}`,
        },
      });
      if (resp.status === 404) {
        setHasToken(false);
      } else if (resp.ok) {
        setHasToken(true);
      } else {
        // other error
        console.error('Error in /api/tokens/me:', resp.status);
        setHasToken(false);
      }
    } catch (e) {
      console.error('Unexpected error checking token me:', e);
      setHasToken(false);
    }
  }, []);

  useEffect(() => {
    fetchMe();
    const off = onAuthChange(() => fetchMe());
    return off;
  }, [fetchMe]);

  useEffect(() => {
    // after me / auth is loaded, check token
    if (!loading) {
      checkTokenMe();
    }
  }, [loading, checkTokenMe]);

  const handleDisconnect = () => {
    clearToken();
    setMe(null);
    setAirInfo(null);
    setHasToken(false);
    setErrMsg('You need to sign in.');
    router.push('/');
  };

  if (loading) {
    return (
      <div className="w-full max-w-md mx-auto px-4 py-6">
        <p className="text-sm text-zinc-400">Loading profile…</p>
      </div>
    );
  }

  if (errMsg && !me && !airInfo) {
    return (
      <div className="w-full max-w-md mx-auto px-4 py-6">
        <p className="text-sm text-red-600 mb-3">{errMsg}</p>
        <Link
          href="/"
          className="inline-block px-4 py-2 rounded-lg bg-black text-white text-sm"
        >
          Go to Home & Sign In
        </Link>
      </div>
    );
  }

  // AIR-only branch (no backend me, but AIR login exists)
  if (!me && airInfo) {
    const name = airInfo.displayName || airInfo.handle || 'AIR User';
    const idText = airInfo.id || airInfo.abstractAccountAddress || '—';
    const avatar = airInfo.avatarUrl || airInfo.picture || null;

    return (
      <div className="w-full max-w-3xl mx-auto px-4 py-6 space-y-6 app-bg-gradient">
        <div className="flex items-start gap-5">
          <div className="relative h-28 w-28 overflow-hidden rounded-2xl surface-card border-glow">
            {avatar && (
              <Image
                src={avatar}
                alt={name}
                fill
                sizes="112px"
                style={{ objectFit: 'cover' }}
              />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-2xl font-semibold truncate gradient-text">{name}</div>
            <div className="text-sm text-zinc-400 truncate">{idText}</div>
            <div className="mt-3 flex items-center gap-3">
              {!airInfo.handle && <ConnectXButton onClick={() => startXLogin()} />}
            </div>
          </div>
        </div>

        <IdentityTasks />

        <div className="mt-6">
          {
            hasToken ? (
              <MyTokenPanel />
            ) : (
              <button
                onClick={() => setShowLaunchModal(true)}
                className="btn-hero-launch"
              >
                Launch Token
              </button>
            )
          }
        </div>

        <CampaignsSection />

        <div className="pt-2">
          <AirAuthToggle />
        </div>

        {
          !hasToken && (
            <LaunchTokenModal
              open={showLaunchModal}
              onClose={() => setShowLaunchModal(false)}
            />
          )
        }

        <section className="mt-8 p-4 surface-card border-glow rounded">
          <h2 className="text-lg font-semibold">Wallet / AIR Devnet Demo</h2>
          <AirWalletDemo />
        </section>
      </div>
    );
  }

  // Backend user branch
  return (
    <div className="w-full max-w-3xl mx-auto px-4 py-6 space-y-6 app-bg-gradient">
      {/* Profile header */}
      <div className="flex items-start gap-5">
        <div className="relative h-28 w-28 overflow-hidden rounded-2xl surface-card border-glow">
          <Image
            src={me?.profile_photo_url ?? '/icon.png'}
            alt={me?.username ? `@${me.username}` : me?.email ?? ''}
            fill
            sizes="112px"
            style={{ objectFit: 'cover' }}
            priority
          />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-2xl font-semibold truncate gradient-text">
            {me?.username
              ? `@${me.username}`
              : `${me?.email ?? ''} (please Connect X)`}
          </div>
          <div className="text-sm text-zinc-400 truncate">{me?.email}</div>
          <div className="mt-3 flex items-center gap-3">
            {!me?.username && <ConnectXButton onClick={() => startXLogin()} />}
            <button
              onClick={handleDisconnect}
              className="px-3 py-1.5 rounded-md border border-black/10 dark:border-white/10 text-xs"
            >
              Disconnect
            </button>
          </div>
        </div>
      </div>

      <div className="surface-card border-glow p-4 text-sm">
        <div className="mb-2 font-medium">Account</div>
        <div className="grid grid-cols-3 gap-y-1">
          <div className="text-zinc-400">Email</div>
          <div className="col-span-2 font-mono break-all">{me?.email}</div>
          <div className="text-zinc-400">Username</div>
          <div className="col-span-2 font-mono">{me?.username ?? '(please Connect X)'}</div>
        </div>
      </div>

      <IdentityTasks />

      <div className="mt-6">
        {hasToken ? (
          <MyTokenPanel />
        ) : (
          <button
            onClick={() => setShowLaunchModal(true)}
            className="btn-hero-launch"
          >
            Launch Token
          </button>
        )}
      </div>

      <CampaignsSection />

      <div className="pt-2">
        <AirAuthToggle />
      </div>

      {
        !hasToken && (
          <LaunchTokenModal
            open={showLaunchModal}
            onClose={() => setShowLaunchModal(false)}
          />
        )
      }

      <section className="mt-8 p-4 surface-card border-glow rounded">
        <h2 className="text-lg font-semibold">Wallet / AIR Devnet Demo</h2>
        <AirWalletDemo />
      </section>
    </div>
  );
}