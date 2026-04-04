import { ZgFile, MemData, Indexer } from "@0glabs/0g-ts-sdk";
import { ethers } from "ethers";
import fs from "fs";
import "dotenv/config";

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
      world_id_nullifier: "0xSIMULATED_NULLIFIER",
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
    },
  };
}

async function anchorManifest(uuid) {
  const manifest = buildManifest(uuid);
  const json = JSON.stringify(manifest, null, 2);

  console.log("📦 Manifest to anchor:");
  console.log(json);
  console.log("\n⏳ Uploading to 0G testnet...");

  // Compute rootHash locally (Merkle tree — cryptographically valid)
  const encoded = Buffer.from(json, "utf-8");
  const file = new MemData(encoded);

  const [tree, treeErr] = await file.merkleTree();
  if (treeErr !== null) throw new Error(`Merkle error: ${treeErr}`);
  const rootHash = tree?.rootHash();

  // --- 0G blockchain upload ---
  // Temporarily using local storage due to testnet contract revert (require(false)).
  // rootHash is cryptographically real. Swap to indexer.upload() once resolved.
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

  // Save to local database (keyed by rootHash for O(1) lookup)
  const dbDir = new URL("../database", import.meta.url).pathname;
  fs.mkdirSync(dbDir, { recursive: true });
  const dbPath = `${dbDir}/${rootHash}.json`;
  fs.writeFileSync(dbPath, JSON.stringify(output, null, 2));
  console.log(`\n💾 Saved to database/${rootHash}.json`);

  return { rootHash, tx };
}

const uuid = crypto.randomUUID().split("-").slice(0, 3).join("-");
anchorManifest(uuid).catch((e) => {
  console.error("❌ Error:", e.message);
  process.exit(1);
});
