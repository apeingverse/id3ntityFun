'use client';

import { useEffect, useState } from 'react';

type Eruda = {
  init: (opts?: Record<string, unknown>) => void;
  show: () => void;
  hide: () => void;
  destroy: () => void;
  get?: (name: string) => unknown;
};

declare global {
  interface Window {
    __eruda?: Eruda;
  }
}

let erudaLoaded = false;

export default function MobileDebug() {
  const [enabled, setEnabled] = useState(false);

  // Optional auto-enable via ?debug=1, localStorage, or env flag
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const auto =
      params.has('debug') ||
      window.localStorage.getItem('eruda') === 'true' ||
      process.env.NEXT_PUBLIC_ENABLE_ERUDA === 'true';

    if (auto) void enableEruda(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function enableEruda(show: boolean) {
    if (!erudaLoaded) {
      const mod = await import('eruda');
      // Some bundlers expose default, others the module itself—handle both.
      const eruda = (('default' in mod ? mod.default : mod) as unknown) as Eruda;
      eruda.init();
      window.__eruda = eruda;
      erudaLoaded = true;
    }
    if (show && window.__eruda) window.__eruda.show();
    window.localStorage.setItem('eruda', 'true');
    setEnabled(true);
  }

  function disableEruda() {
    try {
      window.__eruda?.hide(); // or .destroy() to fully remove
    } catch {
      // no-op
    }
    window.localStorage.removeItem('eruda');
    setEnabled(false);
  }

  return (
    <button
      onClick={() => (enabled ? disableEruda() : enableEruda(true))}
      aria-label={enabled ? 'Hide Dev Tools' : 'Show Dev Tools'}
      style={{
        position: 'fixed',
        right: 12,
        bottom: 12,
        width: 48,
        height: 48,
        borderRadius: 14,
        background: 'rgba(0,0,0,0.78)',
        color: '#fff',
        border: '1px solid rgba(255,255,255,0.2)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 11,
        zIndex: 2147483647,
        boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
        WebkitTapHighlightColor: 'transparent',
        backdropFilter: 'blur(4px)',
      }}
    >
      {enabled ? 'Hide' : 'Debug'}
    </button>
  );
}
