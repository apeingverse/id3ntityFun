// app/lib/tokens.ts
export const BASE_CHAIN_ID = 8453;

// Native ETH placeholder used by many swap APIs
export const ETH_PLACEHOLDER = "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE";

// Base mainnet
export const USDC_BASE = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const WETH_BASE = "0x4200000000000000000000000000000000000006";

// Decimals
export const DECIMALS: Record<string, number> = {
  [ETH_PLACEHOLDER]: 18,
  [USDC_BASE]: 6,
  [WETH_BASE]: 18,
};

// Simple formatter/parsers
export function toBaseUnits(amount: string, decimals: number): bigint {
  const [int, frac = ""] = amount.split(".");
  const fracPadded = (frac + "0".repeat(decimals)).slice(0, decimals);
  return BigInt(int || "0") * BigInt(10 ** decimals) + BigInt(fracPadded || "0");
}

export function fromBaseUnits(value: bigint, decimals: number): string {
  const s = value.toString().padStart(decimals + 1, "0");
  const int = s.slice(0, -decimals);
  const frac = s.slice(-decimals).replace(/0+$/, "");
  return frac ? `${int}.${frac}` : int;
}
