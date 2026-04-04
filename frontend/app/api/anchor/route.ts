import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import crypto from "crypto";

const DB_DIR = path.join(process.cwd(), "..", "database");

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { veritas_id, location, world_id_nullifier, device_model } = body;

  const uuid = veritas_id ?? crypto.randomUUID().split("-").slice(0, 3).join("-");

  const manifest = {
    veritas_id: uuid,
    timestamp: new Date().toISOString(),
    location: location ?? { lat: 43.5528, lon: 7.0173 },
    identity: {
      world_id_nullifier: world_id_nullifier ?? "0xSIMULATED_NULLIFIER",
      slashing_history: 0,
      reputation_tier: "Verified_Citizen",
    },
    hardware: {
      device_model: device_model ?? "iPhone 15 Pro Max",
      secure_enclave_attestation: "Apple_AppAttest_Valid",
      known_vulnerabilities: false,
    },
    signatures: { ledger_erc7730: null },
  };

  // Compute rootHash (SHA-256 of JSON — mirrors Merkle root for demo)
  const json = JSON.stringify(manifest);
  const rootHash = "0x" + crypto.createHash("sha256").update(json).digest("hex");

  const output = {
    ...manifest,
    _0g_root_hash: rootHash,
    _0g_tx: null,
    _storage_mode: "local",
  };

  fs.mkdirSync(DB_DIR, { recursive: true });
  fs.writeFileSync(path.join(DB_DIR, `${rootHash}.json`), JSON.stringify(output, null, 2));

  return NextResponse.json({ rootHash, veritas_id: uuid });
}
