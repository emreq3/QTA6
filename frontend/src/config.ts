// Runtime configuration. Nothing here is a secret; the app is a static bundle that works from any sub-path.

/** Studio name shown on the Credits screen; the opening opens with its logo (src/art/StudioLogo.tsx, public/brand/). Configure with VITE_QTA6_STUDIO. */
export const STUDIO_NAME: string = ((import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env?.VITE_QTA6_STUDIO as string | undefined) || "GTU QOS GAMES";

export const REPO_URL = "https://github.com/emreq3/QTA6";
/** The public address of the game (GitHub Pages). Used by the "Share Game" link and the QR code; the game itself works from any host and sub-path. */
export const GAME_URL = "https://emreq3.github.io/QTA6/";
export const researchUrl = (ref: string): string => `${REPO_URL}/blob/main/${ref.replace(/^\/+/, "")}`;

const isLocalHost = (): boolean => typeof location !== "undefined" && ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);

/** Base URL of the optional live-science API. `""` = same origin (dev proxy), `null` = disabled (static hosting). */
export function defaultApiBase(): string | null {
  const env = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env?.VITE_QTA6_API;
  if (env !== undefined && env !== "") return env.replace(/\/+$/, "");
  return isLocalHost() ? "" : null;
}

export function normalizeApiBase(v: string): string | null {
  const t = v.trim();
  if (!t) return null;
  try {
    const u = new URL(t);
    if (!["http:", "https:"].includes(u.protocol)) return null;
    return u.origin + u.pathname.replace(/\/+$/, "");
  } catch {
    return null;
  }
}

/** Developers and creators supplied by the project owner; no individual role allocation. */
export const TEAM_MEMBERS: string[] = ["Emre Yücel", "Atakan Berkan Karadeniz", "Mert Efe Sakaroğlu", "Kadir Korkut"];
export const REPO_OWNER = "emreq3";
