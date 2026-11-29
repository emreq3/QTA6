// Hash routes for the static deployment. A hash route needs no server support (GitHub Pages serves one index.html), survives a reload and can be shared as
// a link. Routes only choose WHERE the game opens: a mission link never bypasses the unlock rules (selectMission refuses a locked mission and says why),
// and the Quick Demo keeps its own progress. The opening plays first, as for any visit, and the route is applied when it ends.
export type OverlayRoute = "lab" | "codex" | "sandbox" | "settings" | "credits" | "share" | "challenge" | "crisis";
export type Route =
  | { kind: "menu" } | { kind: "city" } | { kind: "demo" }
  | { kind: "overlay"; overlay: OverlayRoute; tab?: string }
  | { kind: "mission"; id: string };

const OVERLAYS: Record<string, OverlayRoute> = { lab: "lab", "circuit-lab": "lab", codex: "codex", sandbox: "sandbox", settings: "settings", credits: "credits", share: "share", challenge: "challenge", crisis: "crisis" };
const MISSION_ID = /^[A-Z][0-9]{1,2}$/;

/** `#/demo`, `#/city`, `#/lab`, `#/codex`, `#/codex/research`, `#/mission/A1` ... Anything else (including no hash) is "no route". */
export function parseHash(hash: string): Route | null {
  const m = /^#\/?([^?]*)/.exec(hash || "");
  if (!m) return null;
  const parts = m[1].split("/").filter(Boolean);
  if (parts.length === 0) return hash === "#/" ? { kind: "menu" } : null;
  const [head, arg] = [parts[0].toLowerCase(), parts[1]];
  if (head === "menu") return { kind: "menu" };
  if (head === "city" || head === "map" || head === "play" || head === "continue") return { kind: "city" };
  if (head === "demo" || head === "quick-demo") return { kind: "demo" };
  if (head in OVERLAYS) return { kind: "overlay", overlay: OVERLAYS[head], tab: head === "codex" && arg ? arg : undefined };
  if (head === "mission" && arg && MISSION_ID.test(arg.toUpperCase())) return { kind: "mission", id: arg.toUpperCase() };
  return null;
}

/** The hash that describes a screen (used to keep the address bar in step with the game, without adding history entries). */
export function hashFor(r: Route): string {
  switch (r.kind) {
    case "menu": return "#/";
    case "city": return "#/city";
    case "demo": return "#/demo";
    case "overlay": return `#/${r.overlay}${r.tab ? `/${r.tab}` : ""}`;
    case "mission": return `#/mission/${r.id}`;
  }
}
