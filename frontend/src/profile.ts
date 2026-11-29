// The player's profile: the engineer's name and one of six illustrated avatars, chosen on New Game. It is cosmetic only. It lives in its own storage key (never in the
// campaign save), so it cannot change a mission, a score, a star, XP, restoration or any scientific result, and an old save needs no migration.
import { useEffect, useState } from "react";
import { safeStorage } from "./engine";

export const PROFILE_KEY = "qta6.profile";
export const DEFAULT_NAME = "Alex Morgan";
export const MAX_NAME = 20;

export interface Avatar { id: string; label: string; skin: string; hair: string; style: "short" | "bun" | "curls" | "cap" | "long"; glasses: boolean; color: string; accent: string }
/** Original avatars (procedural illustrations; no real person, no third-party art). */
export const AVATARS: Avatar[] = [
  { id: "coast", label: "Coast", skin: "#d9a07a", hair: "#3a2a22", style: "short", glasses: false, color: "#01CDFE", accent: "#B967FF" },
  { id: "sunrise", label: "Sunrise", skin: "#f0c8a0", hair: "#b5651d", style: "long", glasses: false, color: "#FFC857", accent: "#FF9F5A" },
  { id: "neon", label: "Neon", skin: "#a8704f", hair: "#7a2cff", style: "curls", glasses: false, color: "#B967FF", accent: "#01CDFE" },
  { id: "harbor", label: "Harbor", skin: "#6f4a38", hair: "#14101a", style: "cap", glasses: false, color: "#FF9F5A", accent: "#01CDFE" },
  { id: "lagoon", label: "Lagoon", skin: "#c98f6a", hair: "#2a3a6a", style: "bun", glasses: true, color: "#2BC49A", accent: "#01CDFE" },
  { id: "orchid", label: "Orchid", skin: "#e8b896", hair: "#d8d8e8", style: "short", glasses: true, color: "#FF71CE", accent: "#FFC857" },
];
export interface Profile { name: string; avatar: string }
export const DEFAULT_PROFILE: Profile = { name: DEFAULT_NAME, avatar: AVATARS[0].id };

/** Letters (any script), digits, spaces and . ' - only; whitespace collapsed; at most 20 characters; empty becomes the default. The name is only ever shown back to the player. */
export function sanitizeName(raw: unknown): string {
  const s = String(raw ?? "").replace(/[^\p{L}\p{N} .'’-]/gu, "").replace(/\s+/g, " ").trim().slice(0, MAX_NAME).trim();
  return s || DEFAULT_NAME;
}
export const avatarOf = (id: string): Avatar => AVATARS.find((a) => a.id === id) ?? AVATARS[0];

export function loadProfile(storage: Pick<Storage, "getItem"> | null = safeStorage()): Profile {
  try {
    const raw = storage?.getItem(PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const o = JSON.parse(raw);
    return { name: sanitizeName(o?.name), avatar: AVATARS.some((a) => a.id === o?.avatar) ? o.avatar : AVATARS[0].id };
  } catch { return DEFAULT_PROFILE; }
}
const listeners = new Set<() => void>();
export function saveProfile(p: Profile, storage: Pick<Storage, "setItem"> | null = safeStorage()): Profile {
  const clean: Profile = { name: sanitizeName(p.name), avatar: avatarOf(p.avatar).id };
  try { storage?.setItem(PROFILE_KEY, JSON.stringify(clean)); } catch { /* storage may be blocked: the profile then lasts for this session only */ }
  memory = clean; listeners.forEach((l) => l());
  return clean;
}
let memory: Profile | null = null;
export function useProfile(): Profile {
  const [p, setP] = useState<Profile>(() => memory ?? loadProfile());
  useEffect(() => { const l = () => setP(memory ?? loadProfile()); listeners.add(l); return () => { listeners.delete(l); }; }, []);
  return p;
}
/** Test helper: forget the in-memory copy so the next read comes from storage. */
export const resetProfileCache = () => { memory = null; listeners.forEach((l) => l()); };
