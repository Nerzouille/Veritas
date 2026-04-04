import { ZgFile, Indexer } from "@0glabs/0g-ts-sdk";
import { ethers } from "ethers";
import { Readable } from "stream";
import fs from "fs";
import "dotenv/config";

const RPC_URL = "https://evmrpc-testnet.0g.ai";
const INDEXER_URL = "https://indexer-storage-testnet-turbo.0g.ai";

const provider = new ethers.JsonRpcProvider(RPC_URL);
const signer = new ethers.Wallet(process.env.PRIVATE_KEY, provider);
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

  const stream = Readable.from([json]);
  const file = await ZgFile.fromStream(stream, `veritas-${uuid}.json`);

  const [tree, treeErr] = await file.merkleTree();
  if (treeErr !== null) throw new Error(`Merkle error: ${treeErr}`);
  const rootHash = tree?.rootHash();

  const [tx, uploadErr] = await indexer.upload(file, RPC_URL, signer);
  if (uploadErr !== null) throw new Error(`Upload error: ${uploadErr}`);

  console.log("\n✅ Anchored on 0G!");
  console.log("   veritas_id :", uuid);
  console.log("   rootHash   :", rootHash);
  console.log("   tx         :", tx);

  const output = { ...manifest, _0g_root_hash: rootHash, _0g_tx: tx };
  fs.writeFileSync(`manifest-${uuid}.json`, JSON.stringify(output, null, 2));
  console.log(`\n💾 Saved to manifest-${uuid}.json`);

  return { rootHash, tx };
}

const uuid = crypto.randomUUID().split("-").slice(0, 3).join("-");
anchorManifest(uuid).catch((e) => {
  console.error("❌ Error:", e.message);
  process.exit(1);
});
