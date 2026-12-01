"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import React, { useState, useRef } from "react";
import {
  Sparkles, Mic, Image as ImageIcon, SlidersHorizontal, Loader2, User, Shirt,
  X, Gem, Camera, Download, 
} from "lucide-react";

interface AcieData {
  concept_title: string;
  prompt_received: string;
  ai_reasoning: string;
  matched_vector_asset: string;
  image_url?: string;
  glb_model_url?: string;
  textile_node: string;
  color_palette: string[];
  jewelry_pairing: string;
  status: string;
  provider?: string;
  degraded?: boolean;
}

type Kind = "garment" | "skirt" | "outfit" | "jewelry";

const KINDS: Record<Kind, { label: string; starters: string[] }> = {
  garment: {
    label: "Dress & cloth",
    starters: ["A flowing floor-length dress", "Black leather baggy trousers", "A tailored agbada jacket"],
  },
  skirt: {
    label: "Skirt",
    starters: ["A pleated midi skirt", "A sculpted mermaid skirt", "A mini skirt with a bold print"],
  },
  outfit: {
    label: "Full outfit",
    starters: ["A full streetwear outfit, head to toe", "An evening look with heels", "A matching two-piece set"],
  },
  jewelry: {
    label: "Jewellery",
    starters: ["A gold chain necklace", "A sapphire ring in silver", "Rose gold hoop earrings with diamonds"],
  },
};

const GEMS = ["Gold", "Silver", "Rose gold", "Diamond", "Pink diamond", "Yellow diamond", "Black diamond", "Sapphire"];
const SCENES = [
  "on a sunlit Lagos street",
  "on a white studio background",
  "golden hour rooftop",
  "garden party",
  "neon night club",
];

export default function ARIStudio() {
  const [prompt, setPrompt] = useState("");
  const [kind, setKind] = useState<Kind>("garment");
  const [viewMode, setViewMode] = useState<"2d" | "3d">("2d");
  const [displayMode, setDisplayMode] = useState<"ghost_mannequin" | "human_model">("ghost_mannequin");
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [fabricFile, setFabricFile] = useState<File | null>(null);
  const [fabricPreview, setFabricPreview] = useState<string | null>(null);
  const [personFile, setPersonFile] = useState<File | null>(null);
  const [personPreview, setPersonPreview] = useState<string | null>(null);
  const [acieData, setAcieData] = useState<AcieData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fabricInputRef = useRef<HTMLInputElement>(null);
  const personInputRef = useRef<HTMLInputElement>(null);

  const addToPrompt = (text: string) => setPrompt((prev) => (prev.trim() ? `${prev.trim()}, ${text}` : text));

  const handleVoiceInput = () => {
    if (!("webkitSpeechRecognition" in window) && !("SpeechRecognition" in window)) {
      setError("Voice input is not supported in this browser. Try Chrome.");
      return;
    }
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setPrompt((prev) => (prev ? `${prev} ${transcript}` : transcript));
    };
    recognition.start();
  };

  const handleFabricChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFabricFile(file);
      setFabricPreview(URL.createObjectURL(file));
    }
  };

  const handlePersonChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPersonFile(file);
      setPersonPreview(URL.createObjectURL(file));
    }
  };

  const handleSynthesize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    setLoading(true);
    setError(null);
    const formData = new FormData();
    formData.append("prompt", prompt);
    formData.append("display_mode", displayMode);
    if (fabricFile) formData.append("fabric_image", fabricFile);
    if (personFile) formData.append("person_image", personFile);

    const apiBase = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 150000); // free hosting can take ~1 min to wake

    try {
      const res = await fetch(`${apiBase}/api/synthesize-multimodal`, {
        method: "POST",
        body: formData,
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`Server returned status ${res.status}`);
      setAcieData(await res.json());
    } catch (err) {
      console.error("Failed to fetch:", err);
      setError(
        err instanceof DOMException && err.name === "AbortError"
          ? "The engine took too long to respond. Please try again."
          : "Could not reach the ARI engine. Please try again in a moment."
      );
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  };

  return (
    <div className="ari-root min-h-screen flex flex-col antialiased">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=DM+Sans:wght@400;500;600&display=swap');
        .ari-root {
          --ink: #16102e; --paper: #ffffff; --mist: #f6f3ff; --line: #e7e1fa;
          --pink: #ff3d8b; --sun: #ffb400; --violet: #7b3ff2; --mint: #12d6a8; --sky: #2db7ff;
          --grad: linear-gradient(120deg, var(--pink), var(--sun));
          --grad-wild: linear-gradient(120deg, var(--violet), var(--pink) 45%, var(--sun));
          background: var(--paper); color: var(--ink);
          font-family: 'DM Sans', system-ui, sans-serif; position: relative; overflow-x: hidden;
        }
        .ari-display { font-family: 'Bricolage Grotesque', 'DM Sans', system-ui, sans-serif; letter-spacing: -0.03em; }
        .ari-blob { position: absolute; border-radius: 9999px; filter: blur(70px); opacity: .45; pointer-events: none; z-index: 0;
          animation: ari-drift 18s ease-in-out infinite alternate; }
        @keyframes ari-drift { to { transform: translate(40px, -30px) scale(1.12); } }
        .ari-gradtext { background: var(--grad-wild); -webkit-background-clip: text; background-clip: text; color: transparent; }
        .ari-card { background: var(--paper); border: 2px solid var(--ink); border-radius: 24px; box-shadow: 6px 6px 0 var(--ink); }
        .ari-chip { border: 2px solid var(--ink); border-radius: 9999px; background: var(--paper); font-weight: 600; font-size: 13px;
          padding: 7px 14px; transition: transform .15s, background .15s, box-shadow .15s; box-shadow: 2px 2px 0 var(--ink); }
        .ari-chip:hover { transform: translate(-1px,-1px) rotate(-1.5deg); box-shadow: 3px 3px 0 var(--ink); background: var(--mist); }
        .ari-chip[data-on="true"] { background: var(--ink); color: var(--paper); }
        .ari-icon-btn { display:inline-flex; align-items:center; gap:6px; padding: 9px 12px; border-radius: 14px; border: 2px solid var(--line);
          font-size: 13px; font-weight: 600; transition: all .15s; background: var(--paper); }
        .ari-icon-btn:hover { border-color: var(--ink); background: var(--mist); }
        .ari-go { background: var(--grad); border: 2px solid var(--ink); border-radius: 16px; box-shadow: 4px 4px 0 var(--ink);
          font-weight: 700; padding: 13px 22px; display:inline-flex; align-items:center; gap:8px; transition: transform .15s, box-shadow .15s; }
        .ari-go:hover:not(:disabled) { transform: translate(-2px,-2px); box-shadow: 6px 6px 0 var(--ink); }
        .ari-go:active:not(:disabled) { transform: translate(2px,2px); box-shadow: 1px 1px 0 var(--ink); }
        .ari-go:disabled { opacity: .6; cursor: wait; }
        .ari-grid-paper { background-color: var(--mist);
          background-image: radial-gradient(var(--line) 1.5px, transparent 1.5px); background-size: 22px 22px; }
        .ari-psy { background: conic-gradient(from 0deg, var(--pink), var(--sun), var(--mint), var(--sky), var(--violet), var(--pink));
          animation: ari-spin 3s linear infinite; }
        @keyframes ari-spin { to { transform: rotate(360deg); } }
        .ari-sticker { transform: rotate(-2deg); }
        .ari-card textarea::placeholder { color: #8a82a8; }
        .ari-root :focus-visible { outline: 3px solid var(--violet); outline-offset: 2px; }
        @media (prefers-reduced-motion: reduce) { .ari-blob, .ari-psy { animation: none; } .ari-chip:hover { transform: none; } }
      `}</style>

      <div className="ari-blob" style={{ width: 460, height: 460, top: -140, right: -120, background: "var(--pink)" }} />
      <div className="ari-blob" style={{ width: 420, height: 420, bottom: -160, left: -140, background: "var(--sky)", animationDelay: "-6s" }} />
      <div className="ari-blob" style={{ width: 300, height: 300, top: "40%", left: "38%", background: "var(--sun)", opacity: 0.28, animationDelay: "-11s" }} />

      {/* Header */}
      <header className="relative z-10 px-5 sm:px-8 h-20 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="ari-display text-3xl font-extrabold">ARI</span>
          <span className="ari-display text-3xl font-extrabold ari-gradtext">Studio</span>
        </div>
        <nav className="hidden md:flex items-center gap-2 text-sm font-semibold">
          {["Studio", "Collections", "Archive"].map((n, i) => (
            <a key={n} href="#" className={`px-4 py-2 rounded-full ${i === 0 ? "bg-[var(--ink)] text-white" : "hover:bg-[var(--mist)]"}`}>{n}</a>
          ))}
        </nav>
        <button className="ari-chip">Workspace</button>
      </header>

      <main className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 px-5 sm:px-8 pb-12 pt-2 max-w-[1500px] mx-auto w-full">
        {/* Left: controls */}
        <section className="lg:col-span-5 flex flex-col gap-6 min-w-0">
          <div className="space-y-4">
            <span className="ari-sticker inline-block px-3 py-1 rounded-full text-[11px] font-bold tracking-[0.14em] uppercase text-white" style={{ background: "var(--violet)" }}>
              Global rhythm · African heartbeat
            </span>
            <h1 className="ari-display text-5xl sm:text-6xl font-extrabold leading-[0.98]">
              Say it. <span className="ari-gradtext">See it.</span> Wear it.
            </h1>
            <p className="text-base text-[#4b4468] max-w-md leading-relaxed">
              Type it, say it, or drop in a photo. ARI turns your idea into a real look: dresses, skirts, full outfits, gold, diamonds and sapphires.
            </p>
          </div>

          {/* What are you making */}
          <div className="flex flex-wrap gap-2">
            {(Object.keys(KINDS) as Kind[]).map((k) => (
              <button key={k} type="button" className="ari-chip" data-on={kind === k} onClick={() => setKind(k)}>
                {k === "jewelry" && <Gem className="w-3.5 h-3.5 inline -mt-0.5 mr-1" />}
                {KINDS[k].label}
              </button>
            ))}
          </div>

          {/* Prompt card */}
          <form onSubmit={handleSynthesize} className="ari-card p-5 space-y-4">
            <div className="flex flex-wrap gap-2">
              {KINDS[kind].starters.map((s) => (
                <button key={s} type="button" className="ari-chip" onClick={() => setPrompt(s)}>{s}</button>
              ))}
            </div>

            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe it. Fabric, colour, cut, details, and where you want to see it."
              className="w-full bg-transparent text-[17px] leading-relaxed focus:outline-none resize-none"
              suppressHydrationWarning
              spellCheck={false}
            />

            {kind === "jewelry" && (
              <div className="flex flex-wrap gap-2">
                {GEMS.map((g) => (
                  <button key={g} type="button" className="ari-chip" onClick={() => addToPrompt(g.toLowerCase())}>{g}</button>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#8a82a8] mr-1">Scene</span>
              {SCENES.map((s) => (
                <button key={s} type="button" className="ari-chip" onClick={() => addToPrompt(s)}>{s}</button>
              ))}
            </div>

            {(fabricPreview || personPreview) && (
              <div className="flex flex-wrap gap-3">
                {fabricPreview && (
                  <div className="flex items-center gap-2 p-2 pr-3 rounded-2xl border-2 border-[var(--line)]">
                    <img src={fabricPreview} alt="Fabric reference" className="w-11 h-11 object-cover rounded-xl" />
                    <span className="text-xs font-semibold">Fabric</span>
                    <button type="button" aria-label="Remove fabric" onClick={() => { setFabricFile(null); setFabricPreview(null); }}><X className="w-4 h-4" /></button>
                  </div>
                )}
                {personPreview && (
                  <div className="flex items-center gap-2 p-2 pr-3 rounded-2xl border-2 border-[var(--line)]">
                    <img src={personPreview} alt="Your photo" className="w-11 h-11 object-cover rounded-xl" />
                    <span className="text-xs font-semibold">My photo</span>
                    <button type="button" aria-label="Remove my photo" onClick={() => { setPersonFile(null); setPersonPreview(null); }}><X className="w-4 h-4" /></button>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t-2 border-[var(--line)]">
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={handleVoiceInput} className="ari-icon-btn" style={isListening ? { borderColor: "var(--pink)", color: "var(--pink)" } : undefined}>
                  <Mic className={`w-4 h-4 ${isListening ? "animate-pulse" : ""}`} /> Speak
                </button>
                <button type="button" onClick={() => fabricInputRef.current?.click()} className="ari-icon-btn">
                  <ImageIcon className="w-4 h-4" /> Fabric
                </button>
                <button type="button" onClick={() => personInputRef.current?.click()} className="ari-icon-btn">
                  <Camera className="w-4 h-4" /> My photo
                </button>
                <input type="file" ref={fabricInputRef} onChange={handleFabricChange} accept="image/*" className="hidden" />
                <input type="file" ref={personInputRef} onChange={handlePersonChange} accept="image/*" className="hidden" />
              </div>
              <button type="submit" disabled={loading || !prompt.trim()} className="ari-go">
                {loading ? (<><span>Creating</span><Loader2 className="w-4 h-4 animate-spin" /></>) : (<><span>Generate look</span><Sparkles className="w-4 h-4" /></>)}
              </button>
            </div>
            {personPreview && (
              <p className="text-xs text-[#6b6488]">Your photo is attached. Wearing the design on you is coming next, so today it is saved with the request only.</p>
            )}
          </form>

          {/* Display mode */}
          <div className="flex items-center gap-2 text-sm font-semibold">
            <SlidersHorizontal className="w-4 h-4 text-[#8a82a8]" />
            <button type="button" className="ari-chip" data-on={displayMode === "ghost_mannequin"} onClick={() => setDisplayMode("ghost_mannequin")}>
              <Shirt className="w-3.5 h-3.5 inline -mt-0.5 mr-1" />Floating piece
            </button>
            <button type="button" className="ari-chip" data-on={displayMode === "human_model"} onClick={() => setDisplayMode("human_model")}>
              <User className="w-3.5 h-3.5 inline -mt-0.5 mr-1" />On a model
            </button>
          </div>
        </section>

        {/* Right: viewport */}
        <section className="lg:col-span-7 min-w-0">
          <div className="ari-card p-5 sm:p-6 flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-[#8a82a8]">Studio viewport</span>
              <div className="flex gap-1 p-1 rounded-full bg-[var(--mist)]">
                {(["2d", "3d"] as const).map((m) => (
                  <button key={m} type="button" onClick={() => setViewMode(m)}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold ${viewMode === m ? "bg-[var(--ink)] text-white" : ""}`}>
                    {m === "2d" ? "Picture" : "3D (soon)"}
                  </button>
                ))}
              </div>
            </div>

            <div className="ari-grid-paper rounded-[20px] border-2 border-[var(--ink)] relative overflow-hidden flex items-center justify-center aspect-square w-full max-h-[70vh] mx-auto">
              {loading && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-white/80 backdrop-blur-sm text-center px-6">
                  <div className="ari-psy w-16 h-16 rounded-full" />
                  <p className="ari-display text-xl font-bold">Cooking your look</p>
                  <p className="text-xs text-[#6b6488] max-w-xs">The first request can take up to a minute while the engine wakes up.</p>
                </div>
              )}
              {viewMode === "3d" ? (
                <div className="text-center px-6">
                  <Sparkles className="w-10 h-10 mx-auto mb-3" />
                  <p className="ari-display text-2xl font-bold">3D is on the way</p>
                  <p className="text-sm text-[#6b6488]">Spin your design in 3D. Not ready yet.</p>
                </div>
              ) : acieData?.image_url ? (
                <img src={acieData.image_url} alt={acieData.concept_title} className="w-full h-full object-contain" />
              ) : (
                <div className="text-center px-6 space-y-3">
                  <div className="ari-psy w-20 h-20 rounded-full mx-auto opacity-90" />
                  <p className="ari-display text-2xl font-bold">Your look appears here</p>
                  <p className="text-sm text-[#6b6488]">Pick what you are making, describe it, press Generate.</p>
                </div>
              )}
            </div>

            {error && (
              <p className="text-sm font-semibold rounded-xl px-4 py-3 border-2" style={{ borderColor: "var(--pink)", color: "#b3124f", background: "#fff0f6" }}>{error}</p>
            )}

            {acieData && (
              <div className="space-y-3">
                <h2 className="ari-display text-2xl sm:text-3xl font-extrabold leading-tight">{acieData.concept_title}</h2>
                <p className="text-sm text-[#4b4468] leading-relaxed">{acieData.ai_reasoning}</p>
                {acieData.degraded && (
                  <p className="text-xs text-[#6b6488]">Backup image engine used this time. Press Generate again for the main one.</p>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t-2 border-[var(--line)]">
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[#8a82a8]">Palette</span>
                <div className="flex gap-2">
                  {(acieData?.color_palette?.length ? acieData.color_palette : ["#ff3d8b", "#ffb400", "#12d6a8", "#2db7ff", "#7b3ff2"]).map((c, i) => (
                    <span key={i} title={c} className="w-6 h-6 rounded-full border-2 border-[var(--ink)]" style={{ background: c }} />
                  ))}
                </div>
              </div>
              {acieData?.image_url && (
                <a href={acieData.image_url} download="ari-look.jpg" className="ari-icon-btn">
                  <Download className="w-4 h-4" /> Save picture
                </a>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

