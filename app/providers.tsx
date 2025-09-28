"use client";

import { type ReactNode, useMemo } from "react";
import { MiniKitProvider } from "@coinbase/onchainkit/minikit";
import { base, baseSepolia } from "wagmi/chains";
import { WagmiProvider, createConfig, http } from "wagmi";
import { injected } from "wagmi/connectors";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

type Props = { children: ReactNode };

const USE_TESTNET = (process.env.NEXT_PUBLIC_CHAIN_ENV || "").toLowerCase() === "sepolia";
const RPC_BASE = process.env.NEXT_PUBLIC_RPC_BASE || "https://mainnet.base.org";
const RPC_BASE_SEPOLIA = process.env.NEXT_PUBLIC_RPC_BASE_SEPOLIA || "https://sepolia.base.org";

export function Providers({ children }: Props) {
  const wagmiConfig = useMemo(
    () =>
      createConfig({
        chains: [USE_TESTNET ? baseSepolia : base],
        transports: {
          [base.id]: http(RPC_BASE),
          [baseSepolia.id]: http(RPC_BASE_SEPOLIA),
        },
        connectors: [injected()], // enables MetaMask/any injected wallet
        ssr: true,
      }),
    [USE_TESTNET, RPC_BASE, RPC_BASE_SEPOLIA]
  );

  const queryClient = useMemo(() => new QueryClient(), []);

  return (
    <MiniKitProvider
      apiKey={process.env.NEXT_PUBLIC_ONCHAINKIT_API_KEY}
      chain={USE_TESTNET ? baseSepolia : base}
      config={{
        appearance: {
          mode: "auto",
          theme: "mini-app-theme",
          name: process.env.NEXT_PUBLIC_ONCHAINKIT_PROJECT_NAME,
          logo: process.env.NEXT_PUBLIC_ICON_URL,
        },
      }}
    >
      <WagmiProvider config={wagmiConfig}>
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      </WagmiProvider>
    </MiniKitProvider>
  );
}
