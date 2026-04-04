"use client";

import { useState } from "react";
import TopNav from "./components/TopNav";

type Mode = "photo" | "video";

export default function CameraPage() {
  const [mode, setMode] = useState<Mode>("video");
  const [recording, setRecording] = useState(false);

  return (
    <div className="relative h-screen w-full overflow-hidden bg-black flex flex-col">
      <TopNav />

      {/* Viewfinder */}
      <div className="flex-1 relative">
        <div className="absolute inset-0 bg-zinc-950 flex items-center justify-center">
          <span className="text-zinc-800 text-xs tracking-widest uppercase">
            Camera feed
          </span>
        </div>

        {recording && (
          <div className="absolute top-20 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-black/60 px-3 py-1.5 rounded-full">
            <span className="w-2 h-2 rounded-full bg-[#E63946] animate-pulse" />
            <span className="text-white text-xs font-mono tracking-widest">REC</span>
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
              onClick={() => setMode(m)}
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
          onClick={() => setRecording((r) => !r)}
          aria-label={recording ? "Stop" : "Record"}
          className="relative w-20 h-20 flex items-center justify-center"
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
