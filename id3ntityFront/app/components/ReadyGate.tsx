// app/components/ReadyGate.tsx
'use client';
import { useEffect } from 'react';
import { useMiniKit } from '@coinbase/onchainkit/minikit';

export default function ReadyGate() {
  const { isFrameReady, setFrameReady } = useMiniKit();

  useEffect(() => {
    if (!isFrameReady) setFrameReady(); // signals the host to hide the splash
  }, [isFrameReady, setFrameReady]);

  return null;
}
