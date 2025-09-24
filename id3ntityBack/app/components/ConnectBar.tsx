"use client";

import { ConnectWallet } from "@coinbase/onchainkit/wallet";

export default function ConnectBar() {
  return (
    <div className="flex items-center justify-end py-1">
      <ConnectWallet />
    </div>
  );
}
