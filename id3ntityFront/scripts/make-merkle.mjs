import fs from "node:fs";
import keccak256 from "keccak256";
import { MerkleTree } from "merkletreejs";

// EDIT: your input – addresses must be lowercase, amounts in *raw* token units!
const QUEST_ID = 1;
const DECIMALS = 18; // your token
const entries = [
  { address: "0xe517f5274a21c74ae230d99010ad11992d0e836b", amountHuman: "100" },
  { address: "0x870d405b63a92e9631996c78b878a9a4ca9ab115",     amountHuman: "100" },
];

const toRaw = (v) => BigInt(Math.floor(Number(v) * 1e6)) * (10n ** BigInt(DECIMALS - 6)); // quick-and-safe for ints

// Encode each leaf exactly like the Solidity contract expects: keccak256(abi.encode(index, account, amount))
const leaves = entries.map((e, i) => {
  const amount = toRaw(e.amountHuman).toString(); // raw units
  const packed = Buffer.concat([
    Buffer.from(i.toString(16).padStart(64, "0"), "hex"),
    Buffer.from(e.address.slice(2).padStart(64, "0"), "hex"),
    Buffer.from(BigInt(amount).toString(16).padStart(64, "0"), "hex"),
  ]);
  return keccak256(packed);
});

const tree = new MerkleTree(leaves, keccak256, { sortPairs: true });
const root = "0x" + tree.getRoot().toString("hex");

// Build proofs map
const proofs = {};
entries.forEach((e, i) => {
  const amount = toRaw(e.amountHuman).toString();
  const proof = tree.getProof(leaves[i]).map(p => "0x" + p.data.toString("hex"));
  proofs[e.address] = { index: i, amount, proof };
});

// Final JSON the UI/contract both use
const out = {
  questId: QUEST_ID,
  root,
  leaves: proofs
};

fs.mkdirSync("public/proofs", { recursive: true });
fs.writeFileSync(`public/proofs/campaign-${1}.json`, JSON.stringify(out, null, 2));
console.log("Wrote public/proofs/campaign-1.json with root:", root);
