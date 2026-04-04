import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { signManifest } from "../../../lib/eip712";

// ── Privacy ─────────────────────────────────────────────────────
function hashNullifier(nullifier: string) {
  return "0x" + crypto.createHash("sha256").update(nullifier).digest("hex");
}

// ── Rate limiting (in-memory, resets on restart) ────────────────
const hits = new Map<string, { count: number; reset: number }>();
const RATE_LIMIT = 20;       // max requests
const RATE_WINDOW = 60_000;  // per 60s

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = hits.get(ip);
  if (!entry || now > entry.reset) {
    hits.set(ip, { count: 1, reset: now + RATE_WINDOW });
    return false;
  }
  entry.count++;
  return entry.count > RATE_LIMIT;
}

// ── Config ──────────────────────────────────────────────────────
const DB_DIR = path.join(process.cwd(), "..", "database");
const SIGNER_KEY = process.env.SIGNER_PRIVATE_KEY ?? process.env.PRIVATE_KEY ?? "";

export async function POST(req: NextRequest) {
  // Rate limit
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "127.0.0.1";
  if (isRateLimited(ip)) {
    return NextResponse.json({ error: "Rate limited" }, { status: 429 });
  }

  // Parse & validate body
  let body: Record<string, unknown>;
  try {
    body = await req.json();
    if (typeof body !== "object" || body === null) throw new Error();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { veritas_id, location, world_id_nullifier, device_model } = body as {
    veritas_id?: string;
    location?: { lat: number; lon: number };
    world_id_nullifier?: string;
    device_model?: string;
  };

  const uuid = veritas_id ?? crypto.randomUUID().split("-").slice(0, 3).join("-");

  const manifest = {
    veritas_id: uuid,
    timestamp: new Date().toISOString(),
    location: location ?? { lat: 43.5528, lon: 7.0173 },
    identity: {
      world_id_nullifier: hashNullifier(world_id_nullifier ?? "0xSIMULATED_NULLIFIER"),
      slashing_history: 0,
      reputation_tier: "Verified_Citizen",
    },
    hardware: {
      device_model: device_model ?? "Unknown",
      secure_enclave_attestation: "Pending",
      known_vulnerabilities: false,
    },
    signatures: {
      ledger_erc7730: null as string | null,
      signer_address: null as string | null,
      eip712_action: null as string | null,
    },
  };

  // Compute rootHash (SHA-256 of unsigned manifest — matches Merkle root pattern)
  const json = JSON.stringify(manifest);
  const rootHash = "0x" + crypto.createHash("sha256").update(json).digest("hex");

  // ── EIP-712 signing ─────────────────────────────────────────
  let signature: string | null = null;
  let signerAddress: string | null = null;

  if (SIGNER_KEY) {
    const result = await signManifest(
      SIGNER_KEY,
      uuid,
      rootHash,
      manifest.timestamp,
      "CERTIFY_AUTHENTIC",
    );
    signature = result.signature;
    signerAddress = result.signerAddress;
  }

  manifest.signatures.ledger_erc7730 = signature;
  manifest.signatures.signer_address = signerAddress;
  manifest.signatures.eip712_action = "CERTIFY_AUTHENTIC";

  const output = {
    ...manifest,
    _0g_root_hash: rootHash,
    _0g_tx: null,
    _storage_mode: "local",
  };

  fs.mkdirSync(DB_DIR, { recursive: true });
  fs.writeFileSync(path.join(DB_DIR, `${rootHash}.json`), JSON.stringify(output, null, 2));

  return NextResponse.json({
    rootHash,
    veritas_id: uuid,
    signature,
    signerAddress,
  });
}
