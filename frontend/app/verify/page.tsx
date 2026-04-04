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
  preview_color: string; // simulated thumbnail bg
  title: string;
}

const FAKE_RESULTS: VeritasResult[] = [
  {
    veritas_id: "8f3a-4b92-9c1d",
    title: "Press conference — Cannes 2026",
    timestamp: "2026-04-03T21:14:00Z",
    location: { city: "Cannes, France", lat: 43.5528, lon: 7.0173 },
    identity: {
      world_id_nullifier: "0xabc123def456",
      slashing_history: 0,
      reputation_tier: "Verified Citizen",
    },
    hardware: {
      device_model: "iPhone 15 Pro Max",
      secure_enclave_attestation: "Apple AppAttest — Valid",
      known_vulnerabilities: false,
    },
    match_confidence: 98,
    authentic: true,
    preview_color: "bg-zinc-800",
  },
  {
    veritas_id: "3c21-7d04-1a8e",
    title: "Street footage — Nice harbour",
    timestamp: "2026-04-02T14:33:00Z",
    location: { city: "Nice, France", lat: 43.7102, lon: 7.262 },
    identity: {
      world_id_nullifier: "0xdef789abc012",
      slashing_history: 0,
      reputation_tier: "Verified Citizen",
    },
    hardware: {
      device_model: "Pixel 9 Pro",
      secure_enclave_attestation: "Google Play Integrity — Valid",
      known_vulnerabilities: false,
    },
    match_confidence: 94,
    authentic: true,
    preview_color: "bg-zinc-700",
  },
  {
    veritas_id: "UNREGISTERED",
    title: "Viral clip — origin unknown",
    timestamp: "",
    location: { city: "Unknown", lat: 0, lon: 0 },
    identity: {
      world_id_nullifier: "0x000000000000",
      slashing_history: 3,
      reputation_tier: "Flagged",
    },
    hardware: {
      device_model: "Unknown",
      secure_enclave_attestation: "None",
      known_vulnerabilities: true,
    },
    match_confidence: 0,
    authentic: false,
    preview_color: "bg-zinc-900",
  },
];

function formatDate(iso: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

// ---- Search bar ----
function SearchBar({
  value,
  onChange,
  onSubmit,
  onFile,
  loading,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  onFile: (f: File) => void;
  loading: boolean;
}) {
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div className="relative w-full max-w-2xl mx-auto">
      <div className="flex items-center gap-3 px-5 py-3.5 rounded-2xl border border-white/20 bg-white/[0.03] backdrop-blur-sm focus-within:border-white/50 transition-colors">
        {/* Search icon */}
        <svg className="w-4 h-4 text-white/30 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.35-4.35" />
        </svg>

        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onSubmit()}
          placeholder="Search by location, date, World ID…"
          className="flex-1 bg-transparent text-white text-sm placeholder:text-white/25 outline-none"
        />

        {loading && (
          <div className="w-4 h-4 border border-white/20 border-t-white/60 rounded-full animate-spin shrink-0" />
        )}

        {/* Camera / upload button */}
        <button
          onClick={() => fileRef.current?.click()}
          title="Upload media to verify"
          className="shrink-0 text-white/30 hover:text-white transition-colors"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z" />
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM18.75 10.5h.008v.008h-.008V10.5Z" />
          </svg>
        </button>

        <input
          ref={fileRef}
          type="file"
          accept="image/*,video/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onFile(f);
          }}
        />
      </div>
    </div>
  );
}

// ---- Result thumbnail card ----
function ResultCard({
  result,
  onClick,
}: {
  result: VeritasResult;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full text-left group flex gap-4 p-3 rounded-xl hover:bg-white/[0.04] transition-colors"
    >
      {/* Thumbnail */}
      <div className={`w-24 h-16 rounded-lg shrink-0 ${result.preview_color} flex items-center justify-center overflow-hidden`}>
        <svg className="w-6 h-6 text-white/20" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
          <path strokeLinecap="round" d="M15.75 10.5 20.47 5.753M4.5 8.25l2.25 2.25-2.25 2.25" />
          <rect x="2.25" y="6" width="13.5" height="12" rx="2" />
        </svg>
      </div>

      {/* Quick info */}
      <div className="flex flex-col justify-between py-0.5 flex-1 min-w-0">
        <div>
          <p className="text-white text-sm font-medium truncate">{result.title}</p>
          <p className="text-white/40 text-xs mt-0.5">{result.location.city} · {formatDate(result.timestamp)}</p>
        </div>
        <div className="flex items-center gap-2 mt-1">
          <span
            className={`text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full ${
              result.authentic
                ? "text-[#22C55E] bg-[#22C55E]/10"
                : "text-[#F97316] bg-[#F97316]/10"
            }`}
          >
            {result.authentic ? "Authentic" : "Unverified"}
          </span>
          {result.authentic && (
            <span className="text-[10px] text-white/25">{result.match_confidence}% match</span>
          )}
        </div>
      </div>

      {/* Arrow */}
      <svg className="w-4 h-4 text-white/20 group-hover:text-white/50 transition-colors self-center shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="m9 18 6-6-6-6" />
      </svg>
    </button>
  );
}

// ---- Detail view ----
function DetailView({
  result,
  onBack,
}: {
  result: VeritasResult;
  onBack: () => void;
}) {
  return (
    <div className="flex flex-col lg:flex-row gap-8 mt-8 w-full max-w-5xl mx-auto">

      {/* Left — media preview */}
      <div className="lg:flex-1">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-white/40 hover:text-white text-xs mb-4 transition-colors"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back to results
        </button>

        <div className={`w-full aspect-video rounded-2xl ${result.preview_color} flex items-center justify-center`}>
          <svg className="w-12 h-12 text-white/15" fill="none" stroke="currentColor" strokeWidth={1} viewBox="0 0 24 24">
            <path strokeLinecap="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z" />
          </svg>
        </div>

        <p className="text-white text-base font-medium mt-4">{result.title}</p>
        <p className="text-white/40 text-sm mt-1">{result.location.city} · {formatDate(result.timestamp)}</p>

        {/* Status */}
        <div className={`mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg ${
          result.authentic ? "bg-[#22C55E]/10 border border-[#22C55E]/20" : "bg-[#F97316]/10 border border-[#F97316]/20"
        }`}>
          <span className={`w-1.5 h-1.5 rounded-full ${result.authentic ? "bg-[#22C55E]" : "bg-[#F97316]"}`} />
          <span className={`text-xs font-semibold tracking-wider uppercase ${result.authentic ? "text-[#22C55E]" : "text-[#F97316]"}`}>
            {result.authentic ? `Authentic — ${result.match_confidence}% confidence` : "Unverified — no record on 0G"}
          </span>
        </div>
      </div>

      {/* Right — details */}
      <div className="lg:w-72 flex flex-col gap-6">

        <Section title="Source">
          <Field label="Veritas ID" value={<span className="font-mono text-[#7C3AED]">{result.veritas_id}</span>} />
          <Field label="Captured" value={formatDate(result.timestamp)} />
          <Field label="Location" value={result.location.city} />
          {result.authentic && (
            <Field label="Coordinates" value={`${result.location.lat.toFixed(4)}, ${result.location.lon.toFixed(4)}`} />
          )}
        </Section>

        <Section title="Hardware">
          <Field label="Device" value={result.hardware.device_model} />
          <Field
            label="Attestation"
            value={
              <span className={result.hardware.secure_enclave_attestation !== "None" ? "text-[#22C55E]" : "text-[#F97316]"}>
                {result.hardware.secure_enclave_attestation}
              </span>
            }
          />
          <Field
            label="Known CVEs"
            value={
              <span className={result.hardware.known_vulnerabilities ? "text-[#F97316]" : "text-white/60"}>
                {result.hardware.known_vulnerabilities ? "Yes" : "None"}
              </span>
            }
          />
        </Section>

        <Section title="Identity">
          <Field label="World ID" value={
            <span className="font-mono text-white/50">
              {result.identity.world_id_nullifier !== "0x000000000000"
                ? `${result.identity.world_id_nullifier.slice(0, 10)}…`
                : "—"}
            </span>
          } />
          <Field label="Reputation" value={
            <span className={result.identity.slashing_history === 0 ? "text-[#22C55E]" : "text-[#F97316]"}>
              {result.identity.reputation_tier}
            </span>
          } />
          <Field label="Incidents" value={
            <span className={result.identity.slashing_history > 0 ? "text-[#F97316]" : "text-white/60"}>
              {result.identity.slashing_history === 0 ? "None" : result.identity.slashing_history}
            </span>
          } />
        </Section>

        <Section title="Storage">
          <Field label="Network" value={<span className="text-[#7C3AED]">0G Testnet</span>} />
          <Field label="Lookup" value="O(1) exact match" />
        </Section>

      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-white/25 text-[10px] tracking-widest uppercase mb-3">{title}</p>
      <div className="flex flex-col gap-3">
        {children}
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between items-start gap-4">
      <span className="text-white/40 text-xs shrink-0">{label}</span>
      <span className="text-white text-xs text-right">{value}</span>
    </div>
  );
}

// ---- Main page ----
export default function VerifyPage() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<VeritasResult[] | null>(null);
  const [selected, setSelected] = useState<VeritasResult | null>(null);

  function search(nameHint = query) {
    setLoading(true);
    setResults(null);
    setSelected(null);
    setTimeout(() => {
      const isFake = nameHint.toLowerCase().includes("fake") ||
                     nameHint.toLowerCase().includes("deep");
      setResults(isFake ? [FAKE_RESULTS[2]] : FAKE_RESULTS);
      setLoading(false);
    }, 1400);
  }

  function handleFile(file: File) {
    setQuery(file.name);
    search(file.name);
  }

  return (
    <div className="relative min-h-screen bg-black flex flex-col">
      <TopNav />

      <div className="flex-1 flex flex-col items-center px-6 pt-28 pb-16">

        {/* Search bar */}
        <SearchBar
          value={query}
          onChange={setQuery}
          onSubmit={() => search()}
          onFile={handleFile}
          loading={loading}
        />

        {/* Demo shortcuts */}
        {!results && !loading && (
          <div className="mt-4 flex gap-4">
            <button
              onClick={() => { setQuery("press conference cannes"); search("press conference cannes"); }}
              className="text-xs text-white/25 hover:text-white/60 transition-colors"
            >
              cannes 2026
            </button>
            <span className="text-white/10">·</span>
            <button
              onClick={() => { setQuery("deepfake viral"); search("deepfake viral"); }}
              className="text-xs text-white/25 hover:text-white/60 transition-colors"
            >
              deepfake viral
            </button>
          </div>
        )}

        {/* Results list */}
        {results && !selected && (
          <div className="mt-10 w-full max-w-2xl">
            <p className="text-white/30 text-xs mb-4">{results.length} result{results.length !== 1 ? "s" : ""}</p>
            <div className="flex flex-col divide-y divide-white/[0.06]">
              {results.map((r) => (
                <ResultCard key={r.veritas_id} result={r} onClick={() => setSelected(r)} />
              ))}
            </div>
          </div>
        )}

        {/* Detail view */}
        {selected && (
          <DetailView result={selected} onBack={() => setSelected(null)} />
        )}

      </div>
    </div>
  );
}
