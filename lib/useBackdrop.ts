"use client";

// The person's calendar background: a scene, their own photo, or "match the
// city" (the default). Kept on this device, so it works signed in or out.

import { useSyncExternalStore } from "react";
import type { SceneId } from "@/components/Backdrops";

export type BackdropChoice = { kind: "city" } | { kind: "scene"; scene: SceneId } | { kind: "photo"; dataUrl: string } | { kind: "none" };

const KEY = "nesci-calendar-backdrop";
const DEFAULT: BackdropChoice = { kind: "city" };
const listeners = new Set<() => void>();
let cached: { raw: string | null; value: BackdropChoice } | null = null;

function read(): BackdropChoice {
  const raw = localStorage.getItem(KEY);
  if (cached?.raw === raw) return cached.value;
  let value = DEFAULT;
  try {
    if (raw) value = JSON.parse(raw);
  } catch {}
  cached = { raw, value };
  return value;
}

export function setBackdrop(choice: BackdropChoice) {
  try {
    localStorage.setItem(KEY, JSON.stringify(choice));
  } catch {
    alert("That photo is too big to keep on this device. Try a smaller one.");
    return;
  }
  listeners.forEach((l) => l());
}

export function useBackdrop() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    read,
    () => DEFAULT
  );
}

// Shrink a chosen photo (max 1600px wide, JPEG) so it fits in storage
export function photoToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 1600 / img.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(img.src);
      resolve(canvas.toDataURL("image/jpeg", 0.78));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}
