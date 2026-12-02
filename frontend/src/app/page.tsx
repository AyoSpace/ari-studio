"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import React, { useState, useRef } from "react";
import { Mic, Image as ImageIcon, Camera, Loader2, Download, X } from "lucide-react";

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

const GEMS = ["gold", "silver", "rose gold", "diamond", "pink diamond", "yellow diamond", "black diamond", "sapphire"];
const SCENES = [
  "on a sunlit Lagos street",
  "on a white studio background",
  "golden hour rooftop",
  "garden party",
  "neon night club",
];
const SLOTS = 6;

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
  const [wardrobe, setWardrobe] = useState<AcieData[]>([]);
  const [looks, setLooks] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const fabricInputRef = useRef<HTMLInputElement>(null);
  const personInputRef = useRef<HTMLInputElement>(null);

  const level = Math.min(5, Math.ceil(looks / 3));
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
    if (!prompt.trim() || loading) return;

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
      const data: AcieData = await res.json();
      setAcieData(data);
      setViewMode("2d");
      setLooks((n) => n + 1);
      if (data.image_url) setWardrobe((prev) => [data, ...prev].slice(0, SLOTS));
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
        @import url('https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,500;0,6..96,700;1,6..96,500&family=Inter:wght@400;500;600;700;800&display=swap');
        .ari-root{
          --ink:#111111; --paper:#ffffff; --muted:#6b6b6b; --faint:#9a9a9a; --rule:#e4e4e4;
          --serif:'Bodoni Moda','Didot','Times New Roman',serif;
          --sans:'Inter',system-ui,-apple-system,'Segoe UI',sans-serif;
          background:var(--paper); color:var(--ink); font-family:var(--sans); position:relative; overflow-x:hidden;
        }
        /* soft brick wall that fades out downwards */
        .ari-wall{ position:absolute; inset:0; z-index:0; pointer-events:none; opacity:.9;
          background-image:url("data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='64'%3E%3Crect width='96' height='2' fill='%23ececec'/%3E%3Crect y='32' width='96' height='2' fill='%23ececec'/%3E%3Crect width='2' height='32' fill='%23ececec'/%3E%3Crect x='48' y='32' width='2' height='32' fill='%23ececec'/%3E%3C/svg%3E");
          background-size:96px 64px;
          -webkit-mask-image:linear-gradient(to bottom,#000 0,rgba(0,0,0,.55) 35%,transparent 75%);
                  mask-image:linear-gradient(to bottom,#000 0,rgba(0,0,0,.55) 35%,transparent 75%); }
        .ari-serif{ font-family:var(--serif); }
        .ari-lab{ font-size:11px; font-weight:600; letter-spacing:.2em; text-transform:uppercase; }
        .ari-hdr{ background:rgba(255,255,255,.92); backdrop-filter:blur(8px); border-bottom:2px solid var(--ink); position:relative; z-index:5; }
        .ari-navlink{ padding:6px 0; color:var(--muted); border-bottom:2px solid transparent; transition:color .15s,border-color .15s; }
        .ari-navlink:hover{ color:var(--ink); }
        .ari-navlink[aria-current="page"]{ color:var(--ink); border-color:var(--ink); }
        .ari-btn-line{ border:2px solid var(--ink); background:var(--paper); padding:9px 16px; transition:background .15s,color .15s; }
        .ari-btn-line:hover{ background:var(--ink); color:var(--paper); }
        .ari-bar{ display:flex; gap:3px; }
        .ari-bar i{ width:10px; height:10px; border:2px solid var(--ink); background:var(--paper); display:block; }
        .ari-bar i.on{ background:var(--ink); }
        .ari-h1{ font-family:var(--serif); font-weight:700; letter-spacing:-.035em; line-height:.95; font-size:clamp(46px,6.2vw,80px); }
        .ari-h1 em{ font-weight:500; font-style:italic; }
        .ari-pick button{ font-size:11px; font-weight:600; letter-spacing:.18em; text-transform:uppercase; color:var(--faint); padding:6px 0; transition:color .15s; display:inline-flex; align-items:center; gap:8px; }
        .ari-pick button:hover{ color:var(--ink); }
        .ari-pick button[aria-pressed="true"]{ color:var(--ink); }
        .ari-pick button[aria-pressed="true"]::before{ content:""; border-left:8px solid var(--ink); border-top:5px solid transparent; border-bottom:5px solid transparent; }
        .ari-card{ background:var(--paper); border:3px solid var(--ink); box-shadow:7px 7px 0 var(--ink); }
        .ari-link{ font-size:13px; font-weight:500; color:#333; border-bottom:1.5px dotted #777; padding-bottom:1px; transition:color .15s,border-color .15s; text-align:left; }
        .ari-link:hover{ color:var(--ink); border-bottom-style:solid; border-color:var(--ink); }
        .ari-ta{ font-family:var(--serif); font-style:italic; font-size:21px; line-height:1.4; width:100%; resize:none; background:transparent; }
        .ari-ta:focus{ outline:none; }
        .ari-ta::placeholder{ color:#a8a8a8; }
        .ari-tool{ display:inline-flex; align-items:center; gap:7px; font-size:11px; font-weight:600; letter-spacing:.16em; text-transform:uppercase; color:#333; padding:8px 0; transition:color .15s; }
        .ari-tool:hover{ color:var(--faint); }
        .ari-go{ display:inline-flex; align-items:center; gap:12px; background:var(--ink); color:#fff; padding:6px 20px 6px 6px; box-shadow:4px 4px 0 #bdbdbd; transition:transform .15s,box-shadow .15s; }
        .ari-go:hover:not(:disabled){ transform:translate(-1px,-1px); box-shadow:6px 6px 0 #bdbdbd; }
        .ari-go:active:not(:disabled){ transform:translate(3px,3px); box-shadow:1px 1px 0 #bdbdbd; }
        .ari-go:disabled{ opacity:.45; cursor:not-allowed; }
        .ari-q{ width:42px; height:42px; background:#fff; color:var(--ink); display:grid; place-items:center; font-weight:900; font-size:26px;
          border:3px solid var(--ink); box-shadow:inset -4px -4px 0 #d8d8d8, inset 3px 3px 0 #fff; outline:2px solid #fff; }
        .ari-view{ border:1.5px solid var(--ink); background:#fff; position:relative; overflow:hidden; display:flex; align-items:center; justify-content:center; aspect-ratio:1/1; max-height:62vh; width:100%; margin:0 auto; }
        .ari-slot{ width:46px; height:46px; border:2px dashed #b5b5b5; background:#fff; overflow:hidden; padding:0; transition:border-color .15s; }
        .ari-slot[data-filled="true"]{ border:2px solid var(--ink); cursor:pointer; }
        .ari-slot[data-filled="true"]:hover{ transform:translateY(-2px); }
        .ari-slot[aria-current="true"]{ box-shadow:0 0 0 2px #fff, 0 0 0 4px var(--ink); }
        .ari-slot img{ width:100%; height:100%; object-fit:cover; object-position:50% 55%; display:block; }
        .ari-floor{ height:28px; border-top:4px solid var(--ink); position:relative; z-index:2;
          background-image:url("data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='64'%3E%3Crect width='96' height='2' fill='%23111'/%3E%3Crect y='32' width='96' height='2' fill='%23111'/%3E%3Crect width='2' height='32' fill='%23111'/%3E%3Crect x='48' y='32' width='2' height='32' fill='%23111'/%3E%3C/svg%3E");
          background-size:96px 64px; background-color:#fff; }
        .ari-spin{ width:44px; height:44px; border:4px solid var(--ink); border-right-color:transparent; border-radius:50%; animation:ari-rot .8s linear infinite; }
        @keyframes ari-rot{ to{ transform:rotate(360deg); } }
        .ari-blink{ animation:ari-bl 1.1s steps(2,start) infinite; }
        @keyframes ari-bl{ to{ visibility:hidden; } }
        .ari-root :focus-visible{ outline:3px solid var(--ink); outline-offset:3px; }
        @media (prefers-reduced-motion:reduce){ .ari-spin,.ari-blink{ animation:none; } .ari-go,.ari-slot{ transition:none; } }
      `}</style>

      <div className="ari-wall" aria-hidden="true" />

      {/* Header */}
      <header className="ari-hdr h-[68px] px-5 sm:px-11 flex items-center justify-between">
        <div className="flex items-baseline gap-3">
          <span className="ari-serif text-[32px] font-bold tracking-[-0.02em] leading-none">ARI</span>
          <span className="ari-lab hidden sm:inline text-[10px]">Studio · Atelier</span>
        </div>
        <nav className="hidden md:flex items-center gap-9 ari-lab" aria-label="Main">
          <a href="#" className="ari-navlink" aria-current="page">Studio</a>
          <a href="#" className="ari-navlink">Collections</a>
          <a href="#" className="ari-navlink">Lookbook</a>
        </nav>
        <div className="flex items-center gap-4 sm:gap-5">
          <span className="ari-lab hidden sm:inline">Looks {String(looks).padStart(3, "0")}</span>
          <div className="ari-bar hidden sm:flex" role="img" aria-label={`Style level ${level} of 5`}>
            {[1, 2, 3, 4, 5].map((n) => (<i key={n} className={n <= level ? "on" : ""} />))}
          </div>
          <button type="button" className="ari-btn-line ari-lab">Workspace</button>
        </div>
      </header>

      <main className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-11 px-5 sm:px-11 pt-8 sm:pt-10 pb-14 max-w-[1500px] mx-auto w-full">
        {/* Left column */}
        <section className="lg:col-span-5 flex flex-col gap-6 min-w-0">
          <h1 className="ari-h1">
            Say it.<br />
            <em>See it.</em> Wear it.
          </h1>
          <p className="text-[15px] leading-[1.65] text-[#3a3a3a] max-w-[440px]">
            Type it, say it, or drop in a photo. ARI turns your idea into a real look: dresses, skirts, full outfits, gold, diamonds and sapphires.
          </p>

          <div className="ari-pick flex flex-wrap gap-x-7 gap-y-1" role="group" aria-label="What are you making">
            {(Object.keys(KINDS) as Kind[]).map((k) => (
              <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>{KINDS[k].label}</button>
            ))}
          </div>

          <form onSubmit={handleSynthesize} className="ari-card p-5 sm:p-6 flex flex-col gap-4">
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {KINDS[kind].starters.map((s) => (
                <button key={s} type="button" className="ari-link" onClick={() => setPrompt(s)}>{s}</button>
              ))}
            </div>

            <label htmlFor="ari-prompt" className="sr-only">Describe your design</label>
            <textarea
              id="ari-prompt"
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe it. Fabric, colour, cut, details, and where you want to see it."
              className="ari-ta"
              suppressHydrationWarning
              spellCheck={false}
            />

            {kind === "jewelry" && (
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                {GEMS.map((g) => (
                  <button key={g} type="button" className="ari-link" onClick={() => addToPrompt(g)}>{g}</button>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {SCENES.map((s) => (
                <button key={s} type="button" className="ari-link" onClick={() => addToPrompt(s)}>{s}</button>
              ))}
            </div>

            {(fabricPreview || personPreview) && (
              <div className="flex flex-wrap gap-3">
                {fabricPreview && (
                  <div className="flex items-center gap-2 border-[1.5px] border-[var(--ink)] p-1.5 pr-2.5">
                    <img src={fabricPreview} alt="Fabric reference" className="w-10 h-10 object-cover" />
                    <span className="ari-lab text-[10px]">Fabric</span>
                    <button type="button" aria-label="Remove fabric" onClick={() => { setFabricFile(null); setFabricPreview(null); }}><X className="w-3.5 h-3.5" /></button>
                  </div>
                )}
                {personPreview && (
                  <div className="flex items-center gap-2 border-[1.5px] border-[var(--ink)] p-1.5 pr-2.5">
                    <img src={personPreview} alt="Your photo" className="w-10 h-10 object-cover" />
                    <span className="ari-lab text-[10px]">My photo</span>
                    <button type="button" aria-label="Remove my photo" onClick={() => { setPersonFile(null); setPersonPreview(null); }}><X className="w-3.5 h-3.5" /></button>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t-[1.5px] border-[var(--ink)]">
              <div className="flex flex-wrap items-center gap-x-5">
                <button type="button" onClick={handleVoiceInput} className="ari-tool">
                  <Mic className={`w-3.5 h-3.5 ${isListening ? "ari-blink" : ""}`} /> {isListening ? "Listening" : "Speak"}
                </button>
                <button type="button" onClick={() => fabricInputRef.current?.click()} className="ari-tool">
                  <ImageIcon className="w-3.5 h-3.5" /> Fabric
                </button>
                <button type="button" onClick={() => personInputRef.current?.click()} className="ari-tool">
                  <Camera className="w-3.5 h-3.5" /> My photo
                </button>
                <input type="file" ref={fabricInputRef} onChange={handleFabricChange} accept="image/*" className="hidden" />
                <input type="file" ref={personInputRef} onChange={handlePersonChange} accept="image/*" className="hidden" />
              </div>
              <button type="submit" disabled={loading || !prompt.trim()} className="ari-go">
                <span className="ari-q">{loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "?"}</span>
                <span className="ari-lab text-[11px] tracking-[0.16em]">{loading ? "Creating" : "Generate look"}</span>
              </button>
            </div>
            {personPreview && (
              <p className="text-xs text-[var(--muted)]">Your photo is attached. Wearing the design on you is coming next, so for now it is only saved with the request.</p>
            )}
          </form>

          <div className="ari-pick flex flex-wrap items-center gap-x-7 gap-y-1" role="group" aria-label="How to show it">
            <span className="ari-lab text-[10px] text-[var(--faint)]">Show it</span>
            <button type="button" aria-pressed={displayMode === "ghost_mannequin"} onClick={() => setDisplayMode("ghost_mannequin")}>Floating piece</button>
            <button type="button" aria-pressed={displayMode === "human_model"} onClick={() => setDisplayMode("human_model")}>On a model</button>
          </div>
        </section>

        {/* Right column: runway */}
        <section className="lg:col-span-7 min-w-0">
          <div className="ari-card p-4 sm:p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="ari-lab">Runway{looks > 0 ? ` · Look ${String(looks).padStart(3, "0")}` : ""}</span>
              <div className="flex gap-5 ari-lab">
                <button type="button" onClick={() => setViewMode("2d")} aria-pressed={viewMode === "2d"}
                  className={viewMode === "2d" ? "border-b-2 border-[var(--ink)]" : "text-[var(--faint)]"}>Picture</button>
                <button type="button" onClick={() => setViewMode("3d")} aria-pressed={viewMode === "3d"}
                  className={viewMode === "3d" ? "border-b-2 border-[var(--ink)]" : "text-[var(--faint)]"}>3D soon</button>
              </div>
            </div>

            <div className="ari-view">
              {loading && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-white/90 text-center px-6">
                  <div className="ari-spin" />
                  <p className="ari-serif text-2xl font-bold">Making your look</p>
                  <p className="text-xs text-[var(--muted)] max-w-xs">The first request can take up to a minute while the engine wakes up.</p>
                </div>
              )}
              {viewMode === "3d" ? (
                <div className="text-center px-6">
                  <p className="ari-serif text-3xl font-bold">3D is coming</p>
                  <p className="text-sm text-[var(--muted)] mt-1">Turn your design around in 3D. Not ready yet.</p>
                </div>
              ) : acieData?.image_url ? (
                <>
                  <img src={acieData.image_url} alt={acieData.concept_title} className="w-full h-full object-contain" />
                  <span className="absolute left-3 top-3 bg-[var(--ink)] text-white ari-lab text-[10px] px-2 py-1">New</span>
                </>
              ) : (
                <div className="text-center px-6 flex flex-col items-center gap-5">
                  <span className="ari-q" style={{ width: 64, height: 64, fontSize: 38 }}>?</span>
                  <div>
                    <p className="ari-serif text-3xl font-bold">Your look appears here</p>
                    <p className="text-sm text-[var(--muted)] mt-1">Describe a piece, then press <span className="font-semibold text-[var(--ink)]">Generate look</span>.</p>
                  </div>
                </div>
              )}
            </div>

            {error && (
              <p role="alert" className="text-sm font-medium border-[1.5px] border-[var(--ink)] px-4 py-3">{error}</p>
            )}

            <div className="flex flex-wrap items-end justify-between gap-5">
              <div className="min-w-0 max-w-xl">
                <h2 className="ari-serif text-[26px] sm:text-[30px] font-bold leading-[1.05] tracking-[-0.02em]">
                  {acieData ? acieData.concept_title : "Awaiting your brief"}
                </h2>
                <p className="ari-serif italic text-[14px] text-[var(--muted)] mt-2 leading-snug">
                  {acieData ? acieData.ai_reasoning : "Your design notes will appear here."}
                </p>
                {acieData?.degraded && (
                  <p className="text-xs text-[var(--faint)] mt-2">Backup image engine used this time. Press Generate again for the main one.</p>
                )}
              </div>
              <div>
                <p className="ari-lab text-[10px] text-[var(--muted)] mb-2 sm:text-right">Wardrobe {wardrobe.length} / {SLOTS}</p>
                <div className="flex gap-2">
                  {Array.from({ length: SLOTS }).map((_, i) => {
                    const item = wardrobe[i];
                    return item ? (
                      <button key={i} type="button" className="ari-slot" data-filled="true"
                        aria-current={acieData === item} aria-label={`Open look: ${item.concept_title}`}
                        onClick={() => { setAcieData(item); setViewMode("2d"); }}>
                        <img src={item.image_url} alt="" />
                      </button>
                    ) : (
                      <span key={i} className="ari-slot" data-filled="false" />
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t-[1.5px] border-[var(--ink)]">
              <div className="flex items-center gap-3">
                <span className="ari-lab text-[10px] text-[var(--muted)]">Palette</span>
                <div className="flex gap-2">
                  {(acieData?.color_palette?.length ? acieData.color_palette : ["#111111", "#6b6b6b", "#bdbdbd", "#ffffff"]).map((c, i) => (
                    <span key={i} title={c} className="w-5 h-5 rounded-full border-2 border-[var(--ink)]" style={{ background: c }} />
                  ))}
                </div>
              </div>
              {acieData?.image_url && (
                <a href={acieData.image_url} download="ari-look.jpg" className="ari-tool">
                  <Download className="w-3.5 h-3.5" /> Save picture
                </a>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="ari-floor" aria-hidden="true" />
    </div>
  );
}
