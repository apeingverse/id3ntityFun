// app/lib/contracts.ts
import type { Address } from "viem";

/** Chain: Base Sepolia (84532). If you switch to mainnet, set this to 8453. */
export const CHAIN_ID = 84532;

/** Addresses you deployed */
export const ADDR = {
  /** LaunchERC20 */
  token:        "0x69f366D46a8869156cFcD931c7546357eCBeFE77" as Address,
  /** CampaignManager */
  campaignMgr:  "0x2B928D801f9c6408bfd5B727B4C87Dd35B139DF4" as Address,
  /**
   * NOTE: UI discovers the vault from CampaignManager.campaigns(id),
   * but we keep this here for quick diagnostics.
   */
  rewardsVault: "0xBAb569B4d192BE489B7Bfb9fb3e8D0B3AbB3edaB" as Address,
} as const;

/* ----------------------------- CampaignManager ---------------------------- */

export const CampaignManagerABI = [
  // reads
  { type: "function", name: "nextCampaignId", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
  {
    type: "function",
    name: "campaigns",
    stateMutability: "view",
    inputs: [{ name: "id", type: "uint256" }],
    outputs: [
      { name: "creator",      type: "address" },
      { name: "token",        type: "address" },
      { name: "rewardsVault", type: "address" },
      { name: "goal",         type: "uint96"  },
      { name: "start",        type: "uint64"  },
      { name: "end",          type: "uint64"  },
      { name: "active",       type: "bool"    },
    ],
  },
  { type: "function", name: "campaignCreator", stateMutability: "view", inputs: [{ type: "uint256" }], outputs: [{ type: "address" }] },
  { type: "function", name: "goalReached",     stateMutability: "view", inputs: [{ type: "uint256" }], outputs: [{ type: "bool" }] },

  // writes
  {
    type: "function",
    name: "setQuestBudget",
    stateMutability: "nonpayable",
    inputs: [{ name: "id", type: "uint256" }, { name: "questId", type: "uint256" }, { name: "amount", type: "uint256" }],
    outputs: [],
  },
  {
    type: "function",
    name: "setMerkleRoot",
    stateMutability: "nonpayable",
    inputs: [{ name: "id", type: "uint256" }, { name: "questId", type: "uint256" }, { name: "root", type: "bytes32" }],
    outputs: [],
  },
] as const;

/* ----------------------- RewardsVaultMerkleMulti ABI ---------------------- */

export const RewardsVaultABI = [
  // reads
  { type: "function", name: "token",   stateMutability: "view", inputs: [], outputs: [{ type: "address" }] },
  { type: "function", name: "owner",   stateMutability: "view", inputs: [], outputs: [{ type: "address" }] },
  { type: "function", name: "manager", stateMutability: "view", inputs: [], outputs: [{ type: "address" }] },
  { type: "function", name: "paused",  stateMutability: "view", inputs: [], outputs: [{ type: "bool"    }] },
  {
    type: "function",
    name: "budgetRemaining",
    stateMutability: "view",
    inputs: [{ type: "uint256" }, { type: "uint256" }], // (campaignId, questId)
    outputs: [{ type: "uint256" }],
  },

  // writes
  {
    type: "function",
    name: "setRoot",
    stateMutability: "nonpayable",
    inputs: [{ type: "uint256" }, { type: "uint256" }, { type: "bytes32" }], // (campaignId, questId, root)
    outputs: [],
  },
  {
    type: "function",
    name: "claim",
    stateMutability: "nonpayable",
    inputs: [
      { name: "campaignId", type: "uint256"  },
      { name: "questId",    type: "uint256"  },
      { name: "account",    type: "address"  },
      { name: "index",      type: "uint256"  },
      { name: "amount",     type: "uint256"  },
      { name: "proof",      type: "bytes32[]" },
    ],
    outputs: [],
  },
] as const;
