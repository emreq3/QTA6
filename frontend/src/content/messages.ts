// Q-PHONE messages. Every message is a pre-written line of this game, chosen from the player's SAVE (there is no language model, no network and nothing is stored: the
// list is recomputed from the save each time). Mission data never comes from here.
import type { Json, Progress } from "../engine";
import { isUnlocked } from "../engine";
import { CAST, DISTRICT_ART, MISSION_NARRATIVE, type CharacterId } from "./narrative";
import { districtRestoration } from "../restoration";

export interface Message { id: string; from: CharacterId; text: string; tag: "call" | "result" | "alarm" | "district" }

/** Oldest first. The phone shows them newest first. */
export function buildMessages(data: Json, progress: Progress, playerName: string): Message[] {
  const out: Message[] = [];
  const missions = data.missions as Json[];
  const done = (id: string) => id in progress.completed;
  out.push({ id: "welcome", from: "qos", tag: "call", text: `Welcome, ${playerName}. Dr. Vega is waiting in the Ocean District. Open the City Map when you are ready.` });
  for (const d of data.districts as Json[]) {
    const open = missions.some((m) => m.district === d.id && isUnlocked(progress, m));
    if (!open) continue;
    const c = CAST[DISTRICT_ART[d.id].character];
    out.push({ id: `district-${d.id}`, from: c.id, tag: "district", text: c.intro[0] });
  }
  for (const m of missions) if (done(m.id)) { const n = MISSION_NARRATIVE[m.id]; if (n) out.push({ id: `result-${m.id}`, from: n.speaker, tag: "result", text: `${m.id} ${m.title}: ${n.success}` }); }
  for (const d of data.districts as Json[]) {
    const open = missions.some((m) => m.district === d.id && isUnlocked(progress, m));
    const r = districtRestoration(data, progress, d.id);
    if (open && r.status !== "Restored" && r.status !== "Recovery") out.push({ id: `alarm-${d.id}`, from: "qos", tag: "alarm", text: `System alarm: ${d.name} is at ${r.percent} % restoration (${r.status}).` });
  }
  if (done("N1")) out.push({ id: "final", from: "qos", tag: "call", text: `NEXUS-1 is back online. Thank you, ${playerName}. The numbers behind it are real simulation results: they are in your Research Log.` });
  return out;
}
