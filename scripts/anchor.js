import { MemData, Indexer } from "@0glabs/0g-ts-sdk";
import { ethers } from "ethers";
import { createHash } from "crypto";
import fs from "fs";
import "dotenv/config";

// ── Privacy: never store raw nullifier — one-way hash only ──────
function hashNullifier(nullifier) {
  return "0x" + createHash("sha256").update(nullifier).digest("hex");
}

// ── EIP-712 config (mirrors frontend/lib/eip712.ts) ────────────
const EIP712_DOMAIN = { name: "Veritas", version: "1", chainId: 16600 };
const EIP712_TYPES = {
  VeritasManifest: [
    { name: "veritasId", type: "string" },
    { name: "contentHash", type: "bytes32" },
    { name: "timestamp", type: "uint256" },
    { name: "action", type: "string" },
  ],
};

// ── Config ──────────────────────────────────────────────────────
const RPC_URL = "https://evmrpc-testnet.0g.ai";
const INDEXER_URL = "https://indexer-storage-testnet-turbo.0g.ai";

const provider = new ethers.JsonRpcProvider(RPC_URL);
const signer = new ethers.Wallet(process.env["PRIVATE_KEY"], provider);
const indexer = new Indexer(INDEXER_URL);

function buildManifest(uuid) {
  return {
    veritas_id: uuid,
    timestamp: new Date().toISOString(),
    location: { lat: 43.5528, lon: 7.0173 },
    identity: {
      world_id_nullifier: hashNullifier("0xSIMULATED_NULLIFIER"),
      slashing_history: 0,
      reputation_tier: "Verified_Citizen",
    },
    hardware: {
      device_model: "iPhone 15 Pro Max",
      secure_enclave_attestation: "Apple_AppAttest_Valid",
      known_vulnerabilities: false,
    },
    signatures: {
      ledger_erc7730: null,
      signer_address: null,
      eip712_action: null,
    },
  };
}

async function anchorManifest(uuid) {
  const manifest = buildManifest(uuid);
  const json = JSON.stringify(manifest, null, 2);

  console.log("📦 Manifest to anchor:");
  console.log(json);
  console.log("\n⏳ Processing...");

  // Compute rootHash locally (Merkle tree — cryptographically valid)
  const encoded = Buffer.from(json, "utf-8");
  const file = new MemData(encoded);

  const [tree, treeErr] = await file.merkleTree();
  if (treeErr !== null) throw new Error(`Merkle error: ${treeErr}`);
  const rootHash = tree?.rootHash();

  // ── EIP-712 signing ─────────────────────────────────────────
  const typedValue = {
    veritasId: uuid,
    contentHash: rootHash,
    timestamp: BigInt(Math.floor(new Date(manifest.timestamp).getTime() / 1000)),
    action: "CERTIFY_AUTHENTIC",
  };

  const signature = await signer.signTypedData(EIP712_DOMAIN, EIP712_TYPES, typedValue);
  const signerAddress = signer.address;

  console.log("\n🔏 EIP-712 Signature:");
  console.log("   signer    :", signerAddress);
  console.log("   signature :", signature.slice(0, 42) + "…");

  // Verify round-trip
  const recovered = ethers.verifyTypedData(EIP712_DOMAIN, EIP712_TYPES, typedValue, signature);
  console.log("   verified  :", recovered.toLowerCase() === signerAddress.toLowerCase() ? "✅ VALID" : "❌ MISMATCH");

  manifest.signatures.ledger_erc7730 = signature;
  manifest.signatures.signer_address = signerAddress;
  manifest.signatures.eip712_action = "CERTIFY_AUTHENTIC";

  // ── 0G blockchain upload ────────────────────────────────────
  const USE_LOCAL_DB = true;
  let tx = null;

  if (!USE_LOCAL_DB) {
    const [receipt, uploadErr] = await indexer.upload(file, RPC_URL, signer);
    if (uploadErr !== null) throw new Error(`Upload error: ${uploadErr}`);
    tx = receipt?.txHash;
    console.log("\n✅ Anchored on 0G (live)!");
  } else {
    console.log("\n⚠️  Local DB mode (testnet issue) — rootHash is cryptographically valid.");
  }

  console.log("   veritas_id :", uuid);
  console.log("   rootHash   :", rootHash);
  if (tx) console.log("   tx         :", tx);

  const output = {
    ...manifest,
    _0g_root_hash: rootHash,
    _0g_tx: tx,
    _storage_mode: USE_LOCAL_DB ? "local" : "0g_testnet",
  };

  // Save to local database
  const dbDir = new URL("../database", import.meta.url).pathname;
  fs.mkdirSync(dbDir, { recursive: true });
  const dbPath = `${dbDir}/${rootHash}.json`;
  fs.writeFileSync(dbPath, JSON.stringify(output, null, 2));
  console.log(`\n💾 Saved to database/${rootHash}.json`);

  return { rootHash, tx, signature };
}

const uuid = crypto.randomUUID().split("-").slice(0, 3).join("-");
anchorManifest(uuid).catch((e) => {
  console.error("❌ Error:", e.message);
  process.exit(1);
});
