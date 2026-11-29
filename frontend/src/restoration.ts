// City restoration (Phase VI, slice 1): how much of the city's quantum network is working again. It is DERIVED from the save, never stored: the same save
// always gives the same percentage, so it cannot be farmed or drift; replaying a mission can raise its stars (up to three) and nothing else.
//
// One mission is worth up to 100 points: 70 for solving it and 10 per star (a solved mission has at least one star, so a solved mission is worth 80-100).
// A district's restoration is the mean over its missions; the city's is the mean over all of them (weighted by mission count).
import type { Json, Progress } from "./engine";
import { starsOf } from "./progression";

export type RestorationStatus = "Critical" | "Stabilizing" | "Recovery" | "Restored";
export const SOLVE_POINTS = 70, STAR_POINTS = 10;
/** Below this the network is Critical; from this to the next the district is Stabilizing; Recovery needs half; Restored needs every mission solved. */
export const STATUS_AT = { stabilizing: 25, recovery: 55 } as const;

export interface Restoration { done: number; total: number; stars: number; maxStars: number; percent: number; status: RestorationStatus }

export const missionPoints = (progress: Progress, id: string): number => (id in progress.completed ? SOLVE_POINTS + STAR_POINTS * starsOf(progress, id) : 0);

function summarize(missions: Json[], progress: Progress): Restoration {
  const total = missions.length, done = missions.filter((m) => m.id in progress.completed).length;
  const stars = missions.reduce((a, m) => a + (m.id in progress.completed ? starsOf(progress, m.id) : 0), 0);
  const points = missions.reduce((a, m) => a + missionPoints(progress, m.id), 0);
  const percent = total ? Math.round(points / total) : 0;
  const status: RestorationStatus = total > 0 && done === total ? "Restored" : percent >= STATUS_AT.recovery ? "Recovery" : percent >= STATUS_AT.stabilizing ? "Stabilizing" : "Critical";
  return { done, total, stars, maxStars: 3 * total, percent, status };
}

export const districtRestoration = (data: Json, progress: Progress, districtId: string): Restoration => summarize((data.missions as Json[]).filter((m) => m.district === districtId), progress);
export const cityRestoration = (data: Json, progress: Progress): Restoration => summarize(data.missions as Json[], progress);
