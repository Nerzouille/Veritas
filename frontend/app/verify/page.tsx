"use client";

import { useState, useRef, useEffect } from "react";
import TopNav from "../components/TopNav";

interface Manifest {
  veritas_id: string;
  timestamp: string;
  location: { city?: string; lat: number; lon: number };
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
  signatures: {
    ledger_erc7730: string | null;
    signer_address: string | null;
    eip712_action: string | null;
  };
  _0g_root_hash: string;
  _0g_tx: string | null;
  _storage_mode: string;
  _sig_valid: boolean | null;
  _sig_recovered: string | null;
}

function formatDate(iso: string) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

function locationLabel(loc: Manifest["location"]) {
  if (loc.city) return loc.city;
  if (loc.lat && loc.lon) return `${loc.lat.toFixed(4)}, ${loc.lon.toFixed(4)}`;
  return "Unknown";
}

// ---- Search bar ----
function SearchBar({ value, onChange, onSubmit, onFile, loading }: {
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
        <svg className="w-4 h-4 text-white/30 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
        </svg>
        <input
          type="text" value={value} onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onSubmit()}
          placeholder="Search by location, device, World ID…"
          className="flex-1 bg-transparent text-white text-sm placeholder:text-white/25 outline-none"
        />
        {loading && <div className="w-4 h-4 border border-white/20 border-t-white/60 rounded-full animate-spin shrink-0" />}
        <button onClick={() => fileRef.current?.click()} title="Upload media to verify"
          className="shrink-0 text-white/30 hover:text-white transition-colors">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.774 48.774 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM18.75 10.5h.008v.008h-.008V10.5Z" />
          </svg>
        </button>
        <input ref={fileRef} type="file" accept="image/*,video/*" className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); }} />
      </div>
    </div>
  );
}

// ---- Signature badge ----
function SigBadge({ valid }: { valid: boolean | null }) {
  if (valid === true) return (
    <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full text-[#7C3AED] bg-[#7C3AED]/10">
      EIP-712
    </span>
  );
  if (valid === false) return (
    <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full text-[#F97316] bg-[#F97316]/10">
      Bad Sig
    </span>
  );
  return (
    <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full text-white/20 bg-white/5">
      Unsigned
    </span>
  );
}

// ---- Result card ----
function ResultCard({ manifest, onClick }: { manifest: Manifest; onClick: () => void }) {
  const authentic = manifest.identity.slashing_history === 0;
  return (
    <button onClick={onClick}
      className="w-full text-left group flex gap-4 p-3 rounded-xl hover:bg-white/[0.04] transition-colors">
      <div className="w-24 h-16 rounded-lg shrink-0 bg-zinc-800 flex items-center justify-center">
        <svg className="w-6 h-6 text-white/20" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
          <path strokeLinecap="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z" />
        </svg>
      </div>
      <div className="flex flex-col justify-between py-0.5 flex-1 min-w-0">
        <div>
          <p className="text-white text-sm font-medium font-mono truncate">{manifest.veritas_id}</p>
          <p className="text-white/40 text-xs mt-0.5">{locationLabel(manifest.location)} · {formatDate(manifest.timestamp)}</p>
        </div>
        <div className="flex items-center gap-2 mt-1">
          <span className={`text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full ${
            authentic ? "text-[#22C55E] bg-[#22C55E]/10" : "text-[#F97316] bg-[#F97316]/10"
          }`}>
            {authentic ? "Authentic" : "Flagged"}
          </span>
          <SigBadge valid={manifest._sig_valid} />
          <span className="text-[10px] text-white/25">{manifest.hardware.device_model}</span>
        </div>
      </div>
      <svg className="w-4 h-4 text-white/20 group-hover:text-white/50 transition-colors self-center shrink-0"
        fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="m9 18 6-6-6-6" />
      </svg>
    </button>
  );
}

// ---- Detail view ----
function DetailView({ manifest, onBack }: { manifest: Manifest; onBack: () => void }) {
  const authentic = manifest.identity.slashing_history === 0;
  const hasSig = !!manifest.signatures?.ledger_erc7730;
  const sigValid = manifest._sig_valid === true;

  return (
    <div className="flex flex-col lg:flex-row gap-8 mt-8 w-full max-w-5xl mx-auto">
      <div className="lg:flex-1">
        <button onClick={onBack}
          className="flex items-center gap-2 text-white/40 hover:text-white text-xs mb-4 transition-colors">
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back to results
        </button>
        <div className="w-full aspect-video rounded-2xl bg-zinc-900 flex items-center justify-center">
          <svg className="w-12 h-12 text-white/15" fill="none" stroke="currentColor" strokeWidth={1} viewBox="0 0 24 24">
            <path strokeLinecap="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z" />
          </svg>
        </div>
        <p className="text-white text-base font-medium mt-4 font-mono">{manifest.veritas_id}</p>
        <p className="text-white/40 text-sm mt-1">{locationLabel(manifest.location)} · {formatDate(manifest.timestamp)}</p>
        <div className="flex items-center gap-3 mt-4">
          <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg ${
            authentic ? "bg-[#22C55E]/10 border border-[#22C55E]/20" : "bg-[#F97316]/10 border border-[#F97316]/20"
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${authentic ? "bg-[#22C55E]" : "bg-[#F97316]"}`} />
            <span className={`text-xs font-semibold tracking-wider uppercase ${authentic ? "text-[#22C55E]" : "text-[#F97316]"}`}>
              {authentic ? "Authentic" : "Flagged"}
            </span>
          </div>
          {hasSig && (
            <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg ${
              sigValid ? "bg-[#7C3AED]/10 border border-[#7C3AED]/20" : "bg-[#F97316]/10 border border-[#F97316]/20"
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${sigValid ? "bg-[#7C3AED]" : "bg-[#F97316]"}`} />
              <span className={`text-xs font-semibold tracking-wider uppercase ${sigValid ? "text-[#7C3AED]" : "text-[#F97316]"}`}>
                {sigValid ? "Signature Valid" : "Signature Invalid"}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="lg:w-80 flex flex-col gap-6">
        <Section title="Source">
          <Field label="Veritas ID" value={<span className="font-mono text-[#7C3AED]">{manifest.veritas_id}</span>} />
          <Field label="Captured" value={formatDate(manifest.timestamp)} />
          <Field label="Location" value={locationLabel(manifest.location)} />
        </Section>
        <Section title="Hardware">
          <Field label="Device" value={manifest.hardware.device_model} />
          <Field label="Attestation" value={
            <span className={manifest.hardware.secure_enclave_attestation !== "None" && manifest.hardware.secure_enclave_attestation !== "Pending"
              ? "text-[#22C55E]" : "text-[#F97316]"}>
              {manifest.hardware.secure_enclave_attestation}
            </span>
          } />
          <Field label="Known CVEs" value={
            <span className={manifest.hardware.known_vulnerabilities ? "text-[#F97316]" : "text-white/60"}>
              {manifest.hardware.known_vulnerabilities ? "Yes" : "None"}
            </span>
          } />
        </Section>
        <Section title="Identity">
          <Field label="World ID" value={
            <span className="font-mono text-white/50">
              {manifest.identity.world_id_nullifier.slice(0, 14)}…
            </span>
          } />
          <Field label="Reputation" value={
            <span className={manifest.identity.slashing_history === 0 ? "text-[#22C55E]" : "text-[#F97316]"}>
              {manifest.identity.reputation_tier}
            </span>
          } />
          <Field label="Incidents" value={
            <span className={manifest.identity.slashing_history > 0 ? "text-[#F97316]" : "text-white/60"}>
              {manifest.identity.slashing_history === 0 ? "None" : manifest.identity.slashing_history}
            </span>
          } />
        </Section>

        {/* ── EIP-712 Signature ────────────────────────────── */}
        <Section title="Cryptographic Proof">
          {hasSig ? (
            <>
              <Field label="Standard" value={<span className="text-[#7C3AED]">EIP-712 / ERC-7730</span>} />
              <Field label="Action" value={
                <span className={manifest.signatures.eip712_action === "CERTIFY_AUTHENTIC"
                  ? "text-[#22C55E]" : "text-[#F97316]"}>
                  {manifest.signatures.eip712_action === "CERTIFY_AUTHENTIC" ? "Certify Authentic" : "Flag Suspicious"}
                </span>
              } />
              <Field label="Signer" value={
                <span className="font-mono text-[#7C3AED] text-[10px]">
                  {manifest.signatures.signer_address?.slice(0, 10)}…{manifest.signatures.signer_address?.slice(-6)}
                </span>
              } />
              <Field label="Signature" value={
                <span className="font-mono text-white/40 text-[10px]">
                  {manifest.signatures.ledger_erc7730?.slice(0, 18)}…
                </span>
              } />
              <Field label="Verified" value={
                <span className={sigValid ? "text-[#22C55E] font-semibold" : "text-[#F97316] font-semibold"}>
                  {sigValid ? "On-chain recoverable" : "INVALID"}
                </span>
              } />
            </>
          ) : (
            <Field label="Status" value={<span className="text-white/30">No signature attached</span>} />
          )}
        </Section>

        <Section title="Storage">
          <Field label="Root Hash" value={
            <span className="font-mono text-[#7C3AED] text-[10px]">
              {manifest._0g_root_hash?.slice(0, 18)}…
            </span>
          } />
          <Field label="Network" value={
            <span className={manifest._storage_mode === "0g_testnet" ? "text-[#7C3AED]" : "text-white/40"}>
              {manifest._storage_mode === "0g_testnet" ? "0G Testnet" : "Local (0G pending)"}
            </span>
          } />
        </Section>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-white/25 text-[10px] tracking-widest uppercase mb-3">{title}</p>
      <div className="flex flex-col gap-3">{children}</div>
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
  const [decodeStatus, setDecodeStatus] = useState<"idle" | "decoding" | "not_found" | "server_offline">("idle");
  const [results, setResults] = useState<Manifest[] | null>(null);
  const [selected, setSelected] = useState<Manifest | null>(null);

  useEffect(() => {
    fetch("/api/verify")
      .then((r) => r.json())
      .then((data) => setResults(Array.isArray(data) ? data : []))
      .catch(() => setResults([]));
  }, []);

  async function search(hint = query) {
    setLoading(true);
    setSelected(null);
    setDecodeStatus("idle");
    const url = hint.trim()
      ? `/api/verify?q=${encodeURIComponent(hint)}`
      : "/api/verify";
    const data = await fetch(url).then((r) => r.json()).catch(() => []);
    setResults(Array.isArray(data) ? data : []);
    setLoading(false);
  }

  async function handleFile(file: File) {
    setDecodeStatus("decoding");
    setSelected(null);
    setResults(null);

    // Send file to watermark decode endpoint → Python FastAPI
    const form = new FormData();
    form.append("file", file);

    const res = await fetch("/api/watermark/decode", {
      method: "POST",
      body: form,
    }).then((r) => r.json()).catch(() => ({ error: "WATERMARK_SERVER_OFFLINE" }));

    if (res?.error === "WATERMARK_SERVER_OFFLINE") {
      setDecodeStatus("server_offline");
      // Reload full list so the UI isn't blank
      const all = await fetch("/api/verify").then((r) => r.json()).catch(() => []);
      setResults(Array.isArray(all) ? all : []);
      return;
    }

    if (res?.veritas_id) {
      // Watermark found — look up the manifest
      const manifests = await fetch(`/api/verify?q=${encodeURIComponent(res.veritas_id)}`)
        .then((r) => r.json()).catch(() => []);
      const match = Array.isArray(manifests) ? manifests[0] : null;
      if (match) {
        setDecodeStatus("idle");
        setSelected(match);
        setResults(manifests);
        return;
      }
    }

    // No watermark or no match in DB
    setDecodeStatus("not_found");
    const all = await fetch("/api/verify").then((r) => r.json()).catch(() => []);
    setResults(Array.isArray(all) ? all : []);
  }

  return (
    <div className="relative min-h-screen bg-black flex flex-col">
      <TopNav />
      <div className="flex-1 flex flex-col items-center px-6 pt-28 pb-16">
        <SearchBar
          value={query} onChange={setQuery}
          onSubmit={() => search()} onFile={handleFile}
          loading={loading || decodeStatus === "decoding"}
        />

        {/* Decode status banners */}
        {decodeStatus === "decoding" && (
          <div className="mt-8 flex items-center gap-3 text-white/50 text-sm">
            <div className="w-4 h-4 border border-white/20 border-t-[#7C3AED] rounded-full animate-spin shrink-0" />
            Extracting watermark…
          </div>
        )}

        {decodeStatus === "server_offline" && (
          <div className="mt-8 w-full max-w-2xl px-4 py-3 rounded-xl border border-[#F97316]/20 bg-[#F97316]/5 flex items-start gap-3">
            <svg className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
            </svg>
            <div>
              <p className="text-[#F97316] text-xs font-semibold">Watermark server offline</p>
              <p className="text-white/40 text-xs mt-0.5">Start it with: <code className="text-white/60 font-mono">cd src/watermark && uvicorn server:app --port 8001</code></p>
              <p className="text-white/30 text-xs mt-1">Or search by Veritas ID manually in the search bar.</p>
            </div>
          </div>
        )}

        {decodeStatus === "not_found" && (
          <div className="mt-8 w-full max-w-2xl px-4 py-3 rounded-xl border border-white/10 bg-white/[0.03] flex items-start gap-3">
            <svg className="w-4 h-4 text-white/30 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0Z" />
            </svg>
            <div>
              <p className="text-white/60 text-xs font-semibold">No watermark found</p>
              <p className="text-white/30 text-xs mt-0.5">This file has no Veritas watermark, or the UUID is not in the database.</p>
            </div>
          </div>
        )}

        {!selected && results !== null && decodeStatus !== "decoding" && (
          <div className="mt-10 w-full max-w-2xl">
            <p className="text-white/30 text-xs mb-4">
              {results.length} record{results.length !== 1 ? "s" : ""} in Veritas DB
            </p>
            {results.length === 0 ? (
              <p className="text-white/20 text-sm text-center mt-12">No results</p>
            ) : (
              <div className="flex flex-col divide-y divide-white/[0.06]">
                {results.map((m) => (
                  <ResultCard key={m._0g_root_hash} manifest={m} onClick={() => setSelected(m)} />
                ))}
              </div>
            )}
          </div>
        )}

        {selected && <DetailView manifest={selected} onBack={() => setSelected(null)} />}
      </div>
    </div>
  );
}
