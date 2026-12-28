"use client";

// The "Background" sheet on the Calendar: pick a scene, your own photo,
// match the city, or none.

import { useRef } from "react";
import Backdrop, { SCENES } from "./Backdrops";
import { photoToDataUrl, setBackdrop, type BackdropChoice } from "@/lib/useBackdrop";
import { CloseIcon } from "./Icons";

export default function BackdropPicker({ choice, onClose }: { choice: BackdropChoice; onClose: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const tile = (on: boolean) =>
    `relative overflow-hidden rounded-2xl aspect-[4/3] text-left ring-2 transition ${on ? "ring-gold" : "ring-transparent hover:ring-gold/40"}`;
  const label = "absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent px-2.5 pb-2 pt-6 text-xs font-semibold text-white";

  async function pickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBackdrop({ kind: "photo", dataUrl: await photoToDataUrl(file) });
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div
        role="dialog"
        aria-label="Calendar background"
        onClick={(e) => e.stopPropagation()}
        className="w-full md:max-w-2xl max-h-[85vh] overflow-y-auto rounded-t-[28px] md:rounded-[28px] border border-gold/20 bg-night-2 p-5 text-[#F3EBDD]"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-gold">Make it yours</p>
            <h2 className="font-serif text-2xl font-bold">Calendar background</h2>
          </div>
          <button onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full bg-white/5">
            <CloseIcon />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
          <button onClick={() => setBackdrop({ kind: "city" })} className={`${tile(choice.kind === "city")} bg-gradient-to-br from-[#2A3A20] to-night`}>
            <span className="absolute inset-0 grid place-items-center text-3xl">📍</span>
            <span className={label}>Match the city</span>
          </button>
          {SCENES.map((s) => (
            <button key={s.id} onClick={() => setBackdrop({ kind: "scene", scene: s.id })} className={tile(choice.kind === "scene" && choice.scene === s.id)}>
              <Backdrop scene={s.id} className="absolute inset-0 h-full w-full" />
              <span className={label}>{s.label}</span>
            </button>
          ))}
          <button onClick={() => fileRef.current?.click()} className={`${tile(choice.kind === "photo")} bg-white/5 border border-dashed border-gold/40`}>
            {choice.kind === "photo" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={choice.dataUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              <span className="absolute inset-0 grid place-items-center text-3xl">📷</span>
            )}
            <span className={label}>{choice.kind === "photo" ? "Your photo · change" : "Your own photo"}</span>
          </button>
          <button onClick={() => setBackdrop({ kind: "none" })} className={`${tile(choice.kind === "none")} bg-night`}>
            <span className="absolute inset-0 grid place-items-center text-sm text-[#F3EBDD]/50">Plain</span>
            <span className={label}>None</span>
          </button>
        </div>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={pickPhoto} />
        <p className="mt-4 text-xs text-[#F3EBDD]/50">Saved on this device. Your photo never leaves your phone or computer.</p>
      </div>
    </div>
  );
}
