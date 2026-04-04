"use client";

import { useState, useRef } from "react";
import TopNav from "../components/TopNav";

interface VeritasResult {
  veritas_id: string;
  timestamp: string;
  location: { city: string; lat: number; lon: number };
  identity: {
    world_id_nullifier: string;
    slashing_history: number;
    reputation_tier: string;
  };
  hardware: {
    device_model: string;
    secure_enclave_attestation: string;
    known_vulnerabilities: boolean;
  };
  match_confidence: number;
  authentic: boolean;
}

// Fake data for demo
const FAKE_DB: Record<string, VeritasResult> = {
  "demo-authentic": {
    veritas_id: "8f3a-4b92-9c1d",
    timestamp: "2026-04-03T21:14:00Z",
    location: { city: "Cannes, France", lat: 43.5528, lon: 7.0173 },
    identity: {
      world_id_nullifier: "0xabc123def456",
      slashing_history: 0,
      reputation_tier: "Verified_Citizen",
    },
    hardware: {
      device_model: "iPhone 15 Pro Max",
      secure_enclave_attestation: "Apple_AppAttest_Valid",
      known_vulnerabilities: false,
    },
    match_confidence: 98,
    authentic: true,
  },
  "demo-fake": {
    veritas_id: "UNREGISTERED",
    timestamp: "",
    location: { city: "Unknown", lat: 0, lon: 0 },
    identity: {
      world_id_nullifier: "0x000000000000",
      slashing_history: 3,
      reputation_tier: "Flagged",
    },
    hardware: {
      device_model: "Unknown",
      secure_enclave_attestation: "NONE",
      known_vulnerabilities: true,
    },
    match_confidence: 0,
    authentic: false,
  },
};

function formatDate(iso: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

export default function VerifyPage() {
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<VeritasResult | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function simulateVerify(name: string) {
    setLoading(true);
    setResult(null);
    // Simulate async lookup — use filename to pick authentic vs fake
    setTimeout(() => {
      const isAuthentic = !name.toLowerCase().includes("fake") &&
                          !name.toLowerCase().includes("deep");
      setResult(FAKE_DB[isAuthentic ? "demo-authentic" : "demo-fake"]);
      setLoading(false);
    }, 1800);
  }

  function handleFile(file: File) {
    setFileName(file.name);
    simulateVerify(file.name);
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }

  return (
    <div className="relative min-h-screen bg-black flex flex-col">
      <TopNav />

      <div className="flex-1 flex flex-col px-6 pt-24 pb-12 max-w-lg mx-auto w-full">

        {/* Upload zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          className={`relative border-2 border-dashed rounded-2xl flex flex-col items-center justify-center gap-3 py-12 cursor-pointer transition-all ${
            dragging
              ? "border-[#FFD60A] bg-[#FFD60A]/5"
              : "border-white/20 hover:border-white/40"
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/*,video/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />
          <span className="text-3xl">🎬</span>
          <p className="text-white text-sm font-medium">
            Drop a video or image to verify
          </p>
          <p className="text-white/30 text-xs">
            or click to browse
          </p>
          {fileName && !loading && !result && (
            <p className="text-[#FFD60A] text-xs mt-1">{fileName}</p>
          )}
        </div>

        {/* Loading */}
        {loading && (
          <div className="mt-8 flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-white/20 border-t-[#7C3AED] rounded-full animate-spin" />
            <p className="text-white/50 text-xs tracking-widest uppercase">
              Querying 0G network…
            </p>
          </div>
        )}

        {/* Result card */}
        {result && !loading && (
          <div className="mt-8 rounded-2xl border border-white/10 overflow-hidden">

            {/* Status banner */}
            <div
              className={`px-6 py-4 flex items-center gap-3 ${
                result.authentic ? "bg-[#22C55E]/15" : "bg-[#F97316]/15"
              }`}
            >
              <span className="text-2xl">
                {result.authentic ? "✅" : "⚠️"}
              </span>
              <div>
                <p className={`font-bold text-lg ${result.authentic ? "text-[#22C55E]" : "text-[#F97316]"}`}>
                  {result.authentic ? "AUTHENTIC" : "UNVERIFIED"}
                </p>
                <p className="text-white/50 text-xs">
                  {result.authentic
                    ? `${result.match_confidence}% confidence · Found on 0G`
                    : "No record found on 0G network"}
                </p>
              </div>
            </div>

            {result.authentic && (
              <div className="px-6 py-5 flex flex-col gap-4">

                {/* Source info */}
                <Row label="Captured">
                  {formatDate(result.timestamp)}
                </Row>
                <Row label="Location">
                  {result.location.city}
                </Row>
                <Row label="Veritas ID">
                  <span className="font-mono text-[#7C3AED]">{result.veritas_id}</span>
                </Row>

                <hr className="border-white/10" />

                {/* Hardware */}
                <Row label="Device">{result.hardware.device_model}</Row>
                <Row label="Secure Enclave">
                  <span className="text-[#22C55E] text-xs">
                    {result.hardware.secure_enclave_attestation}
                  </span>
                </Row>

                <hr className="border-white/10" />

                {/* Identity */}
                <Row label="World ID">
                  <span className="font-mono text-xs text-white/60">
                    {result.identity.world_id_nullifier.slice(0, 14)}…
                  </span>
                </Row>
                <Row label="Reputation">
                  <span className="text-[#22C55E]">{result.identity.reputation_tier}</span>
                </Row>
                <Row label="Slashing history">
                  <span className={result.identity.slashing_history > 0 ? "text-[#F97316]" : "text-[#22C55E]"}>
                    {result.identity.slashing_history === 0
                      ? "Clean"
                      : `${result.identity.slashing_history} incident(s)`}
                  </span>
                </Row>

                {/* 0G badge */}
                <div className="mt-2 flex items-center gap-2 bg-[#7C3AED]/10 border border-[#7C3AED]/30 rounded-lg px-3 py-2">
                  <span className="w-2 h-2 rounded-full bg-[#7C3AED]" />
                  <span className="text-[#7C3AED] text-xs tracking-wide">
                    Anchored on 0G Storage
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Try demo links */}
        {!loading && !result && (
          <div className="mt-6 flex gap-3 justify-center">
            <button
              onClick={() => { setFileName("authentic_video.mp4"); simulateVerify("authentic_video.mp4"); }}
              className="text-xs text-white/30 hover:text-[#22C55E] transition-colors"
            >
              Try authentic demo →
            </button>
            <button
              onClick={() => { setFileName("deepfake_video.mp4"); simulateVerify("deepfake_video.mp4"); }}
              className="text-xs text-white/30 hover:text-[#F97316] transition-colors"
            >
              Try fake demo →
            </button>
          </div>
        )}

        {result && (
          <button
            onClick={() => { setResult(null); setFileName(null); }}
            className="mt-6 text-xs text-white/30 hover:text-white transition-colors text-center"
          >
            ← Verify another
          </button>
        )}
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between items-start gap-4">
      <span className="text-white/40 text-xs shrink-0">{label}</span>
      <span className="text-white text-xs text-right">{children}</span>
    </div>
  );
}
