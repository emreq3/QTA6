// Save file: a backup you can download and load again, in this or another browser. There is no account and no server: the save of the game lives in this
// browser only (localStorage), so a file is the only way to move progress between devices or to keep it when site data is cleared. Nothing here is
// uploaded anywhere. The file is plain JSON; loading one is strictly validated (the same validator as the browser save) and can only ever contain mission
// ids, scores, attempts and flags, never code or settings.
import { SAVE_SCHEMA, emptyProgress, mergeProgress, validateProgress, type Json, type Progress } from "./engine";
import { starsOf } from "./progression";

export const SAVE_EXPORT_FORMAT = "qta6.save-export/1";
/** A real save is a few kilobytes; anything much larger is not a save of this game. */
export const MAX_SAVE_FILE_BYTES = 256 * 1024;

export interface ParsedSave { campaign: Progress | null; demo: Progress | null }

export function buildSaveFile(campaign: Progress, demo: Progress, now: Date = new Date()): string {
  return JSON.stringify({ format: SAVE_EXPORT_FORMAT, game: "QTA6 — Quantum City", exported_at: now.toISOString(), campaign, demo }, null, 2) + "\n";
}

export const saveFileName = (now: Date = new Date()): string => `qta6-save-${now.toISOString().slice(0, 10)}.json`;

/** Parses and validates a save file. Accepts the export format and also a bare save object (what the browser stores). Throws an Error with a plain-language reason. */
export function parseSaveFile(text: string): ParsedSave {
  if (text.length > MAX_SAVE_FILE_BYTES) throw new Error("This file is too large to be a QTA6 save.");
  let raw: Json;
  try { raw = JSON.parse(text); } catch { throw new Error("This file is not valid JSON, so it is not a QTA6 save."); }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("This file does not contain a QTA6 save.");
  try {
    if (raw.format === SAVE_EXPORT_FORMAT) {
      const campaign = raw.campaign === undefined || raw.campaign === null ? null : validateProgress(raw.campaign);
      const demo = raw.demo === undefined || raw.demo === null ? null : validateProgress(raw.demo);
      if (!campaign && !demo) throw new Error("empty");
      return { campaign, demo };
    }
    if (typeof raw.schema === "string") return { campaign: validateProgress(raw), demo: null }; // a bare save as stored by the browser
  } catch (e) {
    if (e instanceof Error && /unsupported save schema/.test(e.message)) throw new Error("This save was written by a version of the game that this one cannot read.");
    throw new Error("This file looks like a QTA6 save but its contents are damaged, so nothing was loaded.");
  }
  throw new Error("This file is not a QTA6 save (unknown format).");
}

/** What loading would do, in numbers the player can check before confirming. */
export function describeSave(p: Progress): { missions: number; stars: number } {
  return { missions: Object.keys(p.completed).length, stars: Object.keys(p.completed).reduce((a, id) => a + starsOf(p, id), 0) };
}

/** `merge` keeps the best of both (nothing is ever lost); `replace` makes the file the new save. */
export function applySave(current: Progress, incoming: Progress, mode: "merge" | "replace"): Progress {
  return mode === "replace" ? { ...incoming, schema: SAVE_SCHEMA } : mergeProgress(current, incoming);
}

/** Reads a chosen file as text (Blob.text where it exists, FileReader otherwise). */
export const readFileText = (f: Blob): Promise<string> => (typeof f.text === "function" ? f.text() : new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(r.error); r.readAsText(f); }));

export { emptyProgress };
