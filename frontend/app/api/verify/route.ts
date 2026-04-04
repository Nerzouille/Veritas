import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { verifySig } from "../../../lib/eip712";

const DB_DIR = path.join(process.cwd(), "..", "database");

interface Manifest {
  veritas_id: string;
  timestamp: string;
  signatures: {
    ledger_erc7730: string | null;
    signer_address: string | null;
    eip712_action: string | null;
  };
  _0g_root_hash: string;
  [key: string]: unknown;
}

/** Verify EIP-712 signature and attach result to manifest */
function attachVerification(m: Manifest): Manifest & { _sig_valid: boolean | null; _sig_recovered: string | null } {
  if (!m.signatures?.ledger_erc7730 || !m.signatures?.signer_address) {
    return { ...m, _sig_valid: null, _sig_recovered: null };
  }

  try {
    const recovered = verifySig(
      m.veritas_id,
      m._0g_root_hash,
      m.timestamp,
      (m.signatures.eip712_action as "CERTIFY_AUTHENTIC" | "FLAG_SUSPICIOUS") ?? "CERTIFY_AUTHENTIC",
      m.signatures.ledger_erc7730,
    );
    return {
      ...m,
      _sig_valid: recovered.toLowerCase() === m.signatures.signer_address.toLowerCase(),
      _sig_recovered: recovered,
    };
  } catch {
    return { ...m, _sig_valid: false, _sig_recovered: null };
  }
}

function loadManifest(filePath: string): Manifest {
  return JSON.parse(fs.readFileSync(filePath, "utf-8"));
}

export async function GET(req: NextRequest) {
  const rootHash = req.nextUrl.searchParams.get("rootHash");
  const query = req.nextUrl.searchParams.get("q");

  // Lookup by rootHash (O(1))
  if (rootHash) {
    const filePath = path.join(DB_DIR, `${rootHash}.json`);
    if (!fs.existsSync(filePath)) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json(attachVerification(loadManifest(filePath)));
  }

  // Search by query — scan all manifests
  if (query) {
    if (!fs.existsSync(DB_DIR)) return NextResponse.json([]);
    const files = fs.readdirSync(DB_DIR).filter((f) => f.endsWith(".json"));
    const q = query.toLowerCase();
    const results = files
      .map((f) => loadManifest(path.join(DB_DIR, f)))
      .filter((m) => JSON.stringify(m).toLowerCase().includes(q))
      .map(attachVerification);
    return NextResponse.json(results);
  }

  // No params — return all manifests
  if (!fs.existsSync(DB_DIR)) return NextResponse.json([]);
  const files = fs.readdirSync(DB_DIR).filter((f) => f.endsWith(".json"));
  const all = files
    .map((f) => loadManifest(path.join(DB_DIR, f)))
    .map(attachVerification);
  return NextResponse.json(all);
}
