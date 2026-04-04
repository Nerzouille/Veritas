"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import TopNav from "./components/TopNav";

type Mode = "photo" | "video";

interface AnchorResult {
  rootHash: string;
  veritas_id: string;
  signature: string | null;
  signerAddress: string | null;
}

export default function CameraPage() {
  const [mode, setMode] = useState<Mode>("video");
  const [recording, setRecording] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [anchoring, setAnchoring] = useState(false);
  const [result, setResult] = useState<AnchorResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);

  // ── Start camera ────────────────────────────────────────────
  const startCamera = useCallback(async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: mode === "video",
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraReady(true);
    } catch {
      setError("Camera access denied — grant permission or use HTTPS");
      setCameraReady(false);
    }
  }, [mode]);

  useEffect(() => {
    startCamera();
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [startCamera]);

  // ── Anchor manifest ─────────────────────────────────────────
  async function anchor(): Promise<AnchorResult | null> {
    setAnchoring(true);
    try {
      const res = await fetch("/api/anchor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          device_model: navigator.userAgent.includes("iPhone") ? "iPhone" :
            navigator.userAgent.includes("Android") ? "Android" : "Desktop Browser",
        }),
      });
      const data = await res.json();
      setResult(data);
      return data;
    } catch {
      setError("Failed to anchor manifest");
      return null;
    } finally {
      setAnchoring(false);
    }
  }

  // ── Capture photo ───────────────────────────────────────────
  async function capturePhoto() {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    await anchor();
  }

  // ── Record video ────────────────────────────────────────────
  function startRecording() {
    const stream = streamRef.current;
    if (!stream) return;
    const recorder = new MediaRecorder(stream, { mimeType: "video/webm" });
    recorderRef.current = recorder;
    recorder.start();
    setRecording(true);
  }

  async function stopRecording() {
    recorderRef.current?.stop();
    setRecording(false);
    await anchor();
  }

  function handleCapture() {
    setResult(null);
    if (mode === "photo") {
      capturePhoto();
    } else {
      if (recording) stopRecording();
      else startRecording();
    }
  }

  return (
    <div className="relative h-screen w-full overflow-hidden bg-black flex flex-col">
      <TopNav />

      {/* Viewfinder */}
      <div className="flex-1 relative">
        {/* Live camera feed */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="absolute inset-0 w-full h-full object-cover"
        />

        {/* Fallback if no camera */}
        {!cameraReady && (
          <div className="absolute inset-0 bg-zinc-950 flex items-center justify-center">
            <span className="text-zinc-600 text-xs tracking-widest uppercase max-w-[200px] text-center">
              {error ?? "Requesting camera…"}
            </span>
          </div>
        )}

        {/* REC indicator */}
        {recording && (
          <div className="absolute top-20 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-black/60 px-3 py-1.5 rounded-full">
            <span className="w-2 h-2 rounded-full bg-[#E63946] animate-pulse" />
            <span className="text-white text-xs font-mono tracking-widest">REC</span>
          </div>
        )}

        {/* Anchoring overlay */}
        {anchoring && (
          <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center gap-4 z-10">
            <div className="w-8 h-8 border-2 border-white/20 border-t-[#7C3AED] rounded-full animate-spin" />
            <p className="text-white/60 text-xs tracking-widest uppercase">Anchoring on 0G…</p>
          </div>
        )}

        {/* Success overlay */}
        {result && !anchoring && (
          <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-10 px-8">
            <div className="max-w-sm w-full bg-zinc-900/90 rounded-2xl p-6 border border-white/10">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 rounded-full bg-[#22C55E]/20 flex items-center justify-center">
                  <svg className="w-4 h-4 text-[#22C55E]" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                  </svg>
                </div>
                <p className="text-white text-sm font-semibold">Anchored & Signed</p>
              </div>
              <div className="flex flex-col gap-2.5">
                <Row label="Veritas ID" value={result.veritas_id} color="#7C3AED" />
                <Row label="Root Hash" value={result.rootHash.slice(0, 22) + "…"} color="#7C3AED" />
                {result.signature && (
                  <Row label="EIP-712 Sig" value={result.signature.slice(0, 22) + "…"} />
                )}
                {result.signerAddress && (
                  <Row label="Signer" value={result.signerAddress.slice(0, 10) + "…" + result.signerAddress.slice(-4)} color="#22C55E" />
                )}
              </div>
              <button
                onClick={() => setResult(null)}
                className="mt-5 w-full py-2 rounded-lg bg-white/10 text-white text-xs font-medium tracking-wider uppercase hover:bg-white/20 transition-colors"
              >
                Continue
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom controls */}
      <div className="pb-14 pt-6 flex flex-col items-center gap-5 bg-black">
        {/* Mode switcher */}
        <div className="flex gap-6">
          {(["photo", "video"] as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => { if (!recording) setMode(m); }}
              className={`text-xs font-bold tracking-widest uppercase transition-all ${
                mode === m ? "text-[#FFD60A]" : "text-white/30"
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        {/* Record button — Leica style */}
        <button
          onClick={handleCapture}
          disabled={!cameraReady && !error}
          aria-label={recording ? "Stop" : mode === "photo" ? "Capture" : "Record"}
          className="relative w-20 h-20 flex items-center justify-center disabled:opacity-30"
        >
          <span className="absolute inset-0 rounded-full border-[3px] border-white" />
          <span
            className={`bg-[#E63946] transition-all duration-200 ${
              recording ? "w-8 h-8 rounded-sm" : "w-14 h-14 rounded-full"
            }`}
          />
        </button>

        <p className="text-[10px] text-white/30 tracking-widest uppercase">
          Veritas · Anchoring on 0G
        </p>
      </div>
    </div>
  );
}

function Row({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="flex justify-between items-center gap-3">
      <span className="text-white/40 text-[11px] shrink-0">{label}</span>
      <span className="text-[11px] font-mono truncate" style={{ color: color ?? "#ffffff99" }}>{value}</span>
    </div>
  );
}
