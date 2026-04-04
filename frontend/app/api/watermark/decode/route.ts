import { NextRequest, NextResponse } from "next/server";

// Proxies to the Python FastAPI watermark server (src/watermark/server.py)
// Start it with: cd src/watermark && uvicorn server:app --port 8001
const WATERMARK_SERVER = process.env.WATERMARK_SERVER_URL ?? "http://localhost:8001";

export async function POST(req: NextRequest) {
  const formData = await req.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const file = formData.get("file");
  if (!file || typeof file === "string") {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  // Forward to Python FastAPI
  const upstream = new FormData();
  upstream.append("file", file);

  try {
    const res = await fetch(`${WATERMARK_SERVER}/decode`, {
      method: "POST",
      body: upstream,
      signal: AbortSignal.timeout(15_000),
    });

    if (!res.ok) {
      const err = await res.text().catch(() => "upstream error");
      return NextResponse.json({ error: err }, { status: res.status });
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (e: unknown) {
    const isConnRefused =
      e instanceof TypeError ||
      (e instanceof Error && (e.message.includes("ECONNREFUSED") || e.message.includes("fetch")));

    return NextResponse.json(
      { error: isConnRefused ? "WATERMARK_SERVER_OFFLINE" : "Decode failed" },
      { status: 503 },
    );
  }
}
