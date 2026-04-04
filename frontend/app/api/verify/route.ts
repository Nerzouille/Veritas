import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

// Database directory — sibling of frontend/
const DB_DIR = path.join(process.cwd(), "..", "database");

export async function GET(req: NextRequest) {
  const rootHash = req.nextUrl.searchParams.get("rootHash");
  const query = req.nextUrl.searchParams.get("q");

  // Lookup by rootHash (O(1))
  if (rootHash) {
    const filePath = path.join(DB_DIR, `${rootHash}.json`);
    if (!fs.existsSync(filePath)) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const manifest = JSON.parse(fs.readFileSync(filePath, "utf-8"));
    return NextResponse.json(manifest);
  }

  // Search by query — scan all manifests
  if (query) {
    if (!fs.existsSync(DB_DIR)) {
      return NextResponse.json([]);
    }
    const files = fs.readdirSync(DB_DIR).filter((f) => f.endsWith(".json"));
    const q = query.toLowerCase();
    const results = files
      .map((f) => JSON.parse(fs.readFileSync(path.join(DB_DIR, f), "utf-8")))
      .filter((m) => {
        const text = JSON.stringify(m).toLowerCase();
        return text.includes(q);
      });
    return NextResponse.json(results);
  }

  // No params — return all manifests (for demo)
  if (!fs.existsSync(DB_DIR)) return NextResponse.json([]);
  const files = fs.readdirSync(DB_DIR).filter((f) => f.endsWith(".json"));
  const all = files.map((f) =>
    JSON.parse(fs.readFileSync(path.join(DB_DIR, f), "utf-8"))
  );
  return NextResponse.json(all);
}
