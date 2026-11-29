import { useEffect, useMemo, useRef, useState } from "react";
import type { Edge, Json } from "../engine";
import { evaluateCorrection } from "../engine";
import { Icon } from "../art";
import { useSettings } from "../settings";
import { useGame } from "../store";
import { Details, Metric, Panel, ResultPanel, f3 } from "./common";
import { ScientificText } from "../math";
import { ResidualCompare } from "./ResidualCompare";

// Interactive decoding lattice. Everything drawn comes from the instance exported by the Python engine:
//  - code-capacity instances: the rotated surface-code lattice (data qubits, Z/X stabilizer plaquettes) with one click target per data qubit;
//  - phenomenological instances: the matching graph per syndrome round, with time-like edges (measurement errors) between rounds.
// Click targets are one circle per error mechanism at pairwise distinct positions (checked in tests) and at least 44 px wide
// at 1:1 scale. The viewBox is fitted to the drawn content. Multi-round instances stack their rounds top to bottom. On narrow
// screens the drawing shrinks with its panel, but never below MIN_SCALE (targets stay >= 30 px, above the 24 px WCAG minimum); below that the box scrolls.
const S = 44;
const R_HIT = 22;
const MARGIN = 8; // blank border around the drawn content inside the viewBox
const SIDE_LABEL = 24; // room for the rotated "left/right boundary" captions
const LAYER_GAP = 30; // vertical gap between the lattices of consecutive syndrome rounds (above the round heading)
const LAYER_HEAD = 24; // height reserved above each round for its heading
const MIN_SCALE = 0.7;

type Pt = { x: number; y: number };
interface Layout {
  W: number; H: number; layers: number; stab: Record<number, "Z" | "X">;
  node: Record<number, Pt>;
  edge: Record<number, { x: number; y: number; a: Pt; b: Pt | null; kind: "data" | "time" | "boundary"; side?: "left" | "right" }>;
  plaquettes: { x: number; y: number; type: string; weight: 2 | 4; pts: string }[];
  data: Pt[];
  /** heading anchor (centre, baseline) for each syndrome round; empty for single-round instances */
  layerLabels: Pt[];
}

type Box = { x0: number; y0: number; x1: number; y1: number };
const emptyBox = (): Box => ({ x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity });
const grow = (bx: Box, x: number, y: number, rx: number, ry = rx) => { bx.x0 = Math.min(bx.x0, x - rx); bx.x1 = Math.max(bx.x1, x + rx); bx.y0 = Math.min(bx.y0, y - ry); bx.y1 = Math.max(bx.y1, y + ry); };

// One layout pass with the origin of round t at org(t). It also measures the drawn extent of each round (time-like edges excluded)
// and of the whole drawing, so the caller can place rounds without overlap and fit the viewBox to the content.
function layoutPass(inst: Json, ui: Json, org: (t: number) => Pt) {
  const d: number = ui.d;
  const geo = ui.geometry as Json | undefined;
  const tOf = (c: number[]) => Math.round(c[2] ?? 0);
  const layers = 1 + Math.max(0, ...Object.values<number[]>(inst.nodes).map(tOf));
  const at0 = (px: number, py: number) => ({ x: org(0).x + px * S, y: org(0).y + py * S });
  const nodePos = (c: number[]) => ({ x: org(tOf(c)).x + c[0] * S, y: org(tOf(c)).y + c[1] * S });
  // Z-type stabilizers are exactly those that have a first-round detector in a Z-memory experiment (verified against Stim in the Python tests)
  const zXY = new Set(Object.values<number[]>(inst.nodes).filter((c) => tOf(c) === 0).map((c) => `${c[0]},${c[1]}`));
  const stab: Layout["stab"] = {};
  for (const [id, c] of Object.entries<number[]>(inst.nodes)) stab[Number(id)] = zXY.has(`${c[0]},${c[1]}`) ? "Z" : "X";
  const node: Layout["node"] = {};
  for (const [id, c] of Object.entries<number[]>(inst.nodes)) node[Number(id)] = nodePos(c);
  const layerBox = Array.from({ length: layers }, emptyBox), all = emptyBox();
  const mark = (t: number | null, x: number, y: number, rx: number, ry = rx) => { if (t !== null) grow(layerBox[t], x, y, rx, ry); grow(all, x, y, rx, ry); };
  for (const [id, c] of Object.entries<number[]>(inst.nodes)) mark(tOf(c), node[Number(id)].x, node[Number(id)].y, 21); // node square + defect ring
  const edge: Layout["edge"] = {};
  const bGroup = new Map<number, number[]>();
  for (const e of inst.edges as Edge[]) if (e.v === null) bGroup.set(e.u, [...(bGroup.get(e.u) ?? []), e.id]);
  const placed: Pt[] = [];
  const MIN_GAP = 2 * R_HIT + 2;
  const free = (p: Pt) => placed.every((q) => Math.hypot(p.x - q.x, p.y - q.y) >= MIN_GAP);
  // Distinct error mechanisms can share a midpoint (e.g. two diagonal space-time edges that cross). Candidate anchors on or near the
  // edge are tried in order until one is at least MIN_GAP away from every target already placed.
  // Time-like targets also keep clear of the stabilizer squares and of the round headings (strict), when some candidate allows it.
  const heads: Box[] = [];
  const clear = (p: Pt) => free(p) && Object.values(node).every((q) => Math.hypot(p.x - q.x, p.y - q.y) >= R_HIT + 16)
    && heads.every((h) => Math.hypot(Math.max(h.x0 - p.x, 0, p.x - h.x1), Math.max(h.y0 - p.y, 0, p.y - h.y1)) >= R_HIT + 3);
  const anchor = (a: Pt, b: Pt, strict = false) => {
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
    const cands: Pt[] = [{ x: mx, y: my }];
    for (const f of [0.2, -0.2, 0.32, -0.32, 0.12, -0.12]) cands.push({ x: mx + ux * len * f, y: my + uy * len * f });
    for (const o of [MIN_GAP, -MIN_GAP, 1.6 * MIN_GAP, -1.6 * MIN_GAP]) cands.push({ x: mx + nx * o, y: my + ny * o });
    if (strict) {
      for (const f of [0.42, -0.42]) cands.push({ x: mx + ux * len * f, y: my + uy * len * f });
      const c = cands.find(clear);
      if (c) return c;
    }
    return cands.find(free) ?? cands[cands.length - 1];
  };
  const HIT_EXT = R_HIT + 6; // target circle + logical-operator ring + its stroke
  // Targets inside a round are placed first, measurement-error (time-like) targets last, so a long time-like edge never takes the
  // spot of a round's own targets; the rounds therefore look the same wherever they are drawn.
  const isTime = (e: Edge) => e.v !== null && tOf(inst.nodes[e.u]) !== tOf(inst.nodes[e.v]);
  const ordered = [...(inst.edges as Edge[]).filter((e) => !isTime(e)), ...(inst.edges as Edge[]).filter(isTime)];
  const headText = (t: number) => (t < layers - 1 ? `syndrome round ${t + 1}` : "final data readout");
  let headX = 0, headY: number[] = [];
  const placeHeads = () => { // headings sit centred above each round, LAYER_HEAD tall; their boxes become obstacles for time-like targets
    const xs = layerBox.filter((bx) => Number.isFinite(bx.x0));
    headX = (Math.min(...xs.map((bx) => bx.x0)) + Math.max(...xs.map((bx) => bx.x1))) / 2;
    headY = layerBox.map((bx) => bx.y0 - 8);
    layerBox.forEach((bx, t) => { const w = headText(t).length * 6.4 + 6; heads.push({ x0: headX - w / 2, x1: headX + w / 2, y0: bx.y0 - 20, y1: bx.y0 - 4 }); });
  };
  for (const e of ordered) {
    if (layers > 1 && !heads.length && isTime(e)) placeHeads();
    const a = node[e.u];
    const dc = inst.data_coords?.[String(e.id)] as number[] | undefined;
    const tu = tOf(inst.nodes[e.u]);
    if (e.v === null) {
      const grp = bGroup.get(e.u) ?? [e.id], k = grp.indexOf(e.id);
      const left = (dc ? dc[0] : inst.nodes[e.u][0]) < d;
      const at = dc ? at0(dc[0], dc[1]) : { x: a.x + (left ? -1 : 1) * 56, y: a.y + (k - (grp.length - 1) / 2) * 46 };
      const pos = dc ? at : (free(at) ? at : anchor(a, at));
      placed.push(pos);
      const b = { x: pos.x + (left ? -0.9 : 0.9) * S, y: pos.y };
      edge[e.id] = { x: pos.x, y: pos.y, a, b, kind: "boundary", side: left ? "left" : "right" };
      mark(tu, pos.x, pos.y, HIT_EXT); mark(tu, b.x, b.y, 3);
    } else {
      const b = node[e.v];
      const timelike = tOf(inst.nodes[e.u]) !== tOf(inst.nodes[e.v]);
      const pos = dc ? at0(dc[0], dc[1]) : anchor(a, b, timelike);
      placed.push(pos);
      edge[e.id] = { x: pos.x, y: pos.y, a, b, kind: timelike ? "time" : "data" };
      mark(timelike ? null : tu, pos.x, pos.y, HIT_EXT);
    }
  }
  const plaquettes: Layout["plaquettes"] = [];
  const data: Layout["data"] = [];
  if (geo) {
    for (const q of geo.data_qubits as Json[]) { const p = at0(q.x, q.y); data.push(p); mark(0, p.x, p.y, 6); }
    const lo = 1, hi = 2 * d - 1;
    for (const m of geo.measure_qubits as Json[]) {
      const x = m.x, y = m.y, p = (px: number, py: number) => { const q = at0(px, py); mark(0, q.x, q.y, 2); return `${q.x},${q.y}`; };
      const inside = x > 0 && x < 2 * d && y > 0 && y < 2 * d;
      let pts: string;
      if (inside) pts = [p(x - 1, y - 1), p(x + 1, y - 1), p(x + 1, y + 1), p(x - 1, y + 1)].join(" ");
      else if (y === 0) pts = [p(x - 1, lo), p(x, 0.2), p(x + 1, lo)].join(" ");
      else if (y === 2 * d) pts = [p(x - 1, hi), p(x, 2 * d - 0.2), p(x + 1, hi)].join(" ");
      else if (x === 0) pts = [p(lo, y - 1), p(0.2, y), p(lo, y + 1)].join(" ");
      else pts = [p(hi, y - 1), p(2 * d - 0.2, y), p(hi, y + 1)].join(" ");
      const c = at0(x, y);
      mark(0, c.x, c.y - 1, 10, 10); // stabilizer type letter drawn at the measure qubit
      plaquettes.push({ x: c.x, y: c.y, type: m.type, weight: inside ? 4 : 2, pts });
    }
  }
  if (layers > 1 && !heads.length) placeHeads();
  return { layers, stab, node, edge, plaquettes, data, layerBox, all, headX, headY };
}

export function layoutInstance(inst: Json, ui: Json): Layout {
  // Pass 1 puts the rounds far apart to measure each round's own drawn extent. Collision-avoiding anchors are translation
  // invariant, so the later passes only move whole rounds; within a round every target keeps its place relative to its neighbours.
  const FAR = 100000;
  const probe = layoutPass(inst, ui, (t) => ({ x: 0, y: t * FAR }));
  const { layers } = probe;
  // Rounds are stacked top to bottom (time runs downwards), each one below the measured box of the previous round plus a gap and a
  // heading. The lattices stay aligned in x so a measurement-error edge joins the same stabilizer in consecutive rounds.
  const head = layers > 1 ? LAYER_HEAD : 0;
  const oy: number[] = [];
  let cursor = 0;
  for (let t = 0; t < layers; t++) {
    const bx = probe.layerBox[t];
    if (!Number.isFinite(bx.y0)) { oy.push(cursor); continue; }
    const rel0 = bx.y0 - t * FAR, rel1 = bx.y1 - t * FAR;
    cursor += (t ? LAYER_GAP : 0) + head;
    oy.push(cursor - rel0);
    cursor += rel1 - rel0;
  }
  // Pass 2 measures the real drawing (time-like targets included); pass 3 shifts it so the content starts at the margin, leaving
  // room on both sides for the boundary captions of the surface-code drawing.
  const mid = layoutPass(inst, ui, (t) => ({ x: 0, y: oy[t] }));
  const side = mid.plaquettes.length ? SIDE_LABEL : 0;
  let top = mid.all.y0;
  mid.layerBox.forEach((bx) => { if (Number.isFinite(bx.y0)) top = Math.min(top, bx.y0 - head); });
  const dx = MARGIN + side - mid.all.x0, dy = MARGIN - top;
  const lay = layoutPass(inst, ui, (t) => ({ x: dx, y: oy[t] + dy }));
  const W = lay.all.x1 + MARGIN + side, H = lay.all.y1 + MARGIN;
  const layerLabels: Pt[] = layers > 1 ? lay.headY.map((y) => ({ x: lay.headX, y })) : [];
  return { W, H, layers, stab: lay.stab, node: lay.node, edge: lay.edge, plaquettes: lay.plaquettes, data: lay.data, layerLabels };
}

export function DecoderWorkspace() {
  const { mission, submitCorrection, last, state, solved, startSample } = useGame();
  const { sfx } = useSettings();
  const ui = mission!.ui as Json;
  const insts: Json[] = ui.instances;
  const model = ui.model as Json | undefined;
  const mode = ui.mode as string;
  const [ix, setIx] = useState(() => Math.min(startSample ?? 0, insts.length - 1)); // a lesson link can open on a chosen syndrome
  const inst = insts[ix];
  const [chosen, setChosen] = useState<number[]>([]);
  const [stack, setStack] = useState<number[]>([]);
  const [shown, setShown] = useState<Json | null>(null);
  const [showMwpm, setShowMwpm] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const edges: Edge[] = inst.edges;
  const events = useMemo(() => new Set<number>(inst.events), [inst]);
  const lay = useMemo(() => layoutInstance(inst, ui), [inst, ui]);
  const preview = useMemo(() => evaluateCorrection(edges, inst.events, chosen, null), [edges, inst, chosen]);
  const residual = useMemo(() => new Set(preview.residual), [preview]);
  const canPlay = state === "strategy_configuration";
  const res = shown && shown.instance === inst.id ? shown : null;
  const flip = (id: number) => { sfx("edge"); setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id])); setStack((s) => [...s, id]); };
  const undo = () => setStack((s) => { if (!s.length) return s; sfx("undo"); const id = s[s.length - 1]; setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id])); return s.slice(0, -1); });
  const clear = () => { sfx("undo"); setChosen([]); setStack([]); };
  const reset = () => { clear(); setShown(null); setShowMwpm(false); };
  const pickInstance = (i: number) => { setIx(i); reset(); };
  useEffect(() => { // keyboard: Ctrl/Cmd+Z undoes the last toggle while focus is inside the workspace
    const el = rootRef.current;
    const h = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); } };
    el?.addEventListener("keydown", h);
    return () => el?.removeEventListener("keydown", h);
  }, []);
  const submit = () => { const r = submitCorrection(inst.id, chosen); setShown(r); if (r) setShowMwpm(false); };
  const mwpmSet = new Set<number>(res?.reference_revealed?.mwpm_edges ?? []);
  const verdict = res ? (!res.valid ? "invalid" : !res.clears_syndrome ? "remaining" : res.logically_correct === false ? "logical_failure" : "success") : null;
  const done = insts.every((i) => solved[i.id]);
  // live status before submitting: the syndrome check is free and immediate; the logical check is only revealed on submission
  const live = chosen.length === 0 ? "Select error edges to connect the glowing defects." : !preview.valid ? "Some selected edges do not exist in this code."
    : preview.residual.length === 0 ? "Syndrome cleared. This is not yet a success: submit to find out whether the logical qubit survived."
      : `${preview.residual.length} defect${preview.residual.length === 1 ? "" : "s"} still unmatched.`;
  const label = (e: Edge) => {
    const k = lay.edge[e.id].kind;
    return `${k === "time" ? "measurement error" : k === "boundary" ? "boundary data-qubit error" : "data-qubit error"} edge ${e.id}${e.v === null ? ` from stabilizer ${e.u} to the boundary` : ` between stabilizers ${e.u} and ${e.v}`}${e.obs ? ", crosses the logical operator" : ""}`;
  };
  return (
    <div className="grid2" ref={rootRef}>
      <div>
        <Panel title={`${mode === "reproduce" ? "Reproduce the alarm pattern" : "Decode"} — distance ${ui.d} rotated surface code, instance ${insts.indexOf(inst) + 1}/${insts.length}`} accent="purple">
          <p className="how-to">{mode === "reproduce" ? "Click circles to place errors until the same pink alarms fire, using as few as you can." : "Each circle is a possible error. Click circles to place errors that explain the pink alarms, so that every alarm is matched, then press Submit."}</p>
          {model && <div className="row"><span className="badge uncertain" title={model.description}>model: {model.label}</span></div>}
          <div className="svgbox" tabIndex={0} role="region" aria-label="Decoding lattice (scrollable)">
            <svg viewBox={`0 0 ${lay.W} ${lay.H}`} width={lay.W} height={lay.H} style={{ width: "100%", maxWidth: lay.W, minWidth: Math.round(lay.W * MIN_SCALE), height: "auto", margin: "0 auto" }} role="group" aria-label="Decoding lattice. Each circle is one possible error; press Enter to toggle your correction on it.">
              {lay.plaquettes.map((p, i) => (
                <g key={i}>
                  <defs><pattern id={`hatch${i}`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#F3EDFF" /><rect width="3" height="8" fill="#DCCBFF" /></pattern></defs>
                  <polygon points={p.pts} fill={p.type === "Z" ? "#D9F5FF" : `url(#hatch${i})`} stroke={p.type === "Z" ? "#0092BB" : "#8F3FE0"} strokeWidth={1.5} opacity={p.weight === 2 ? 0.8 : 1} />
                  <text x={p.x} y={p.y + 5} textAnchor="middle" fontSize={15} fontFamily="JetBrains Mono, monospace" fill={p.type === "Z" ? "#00688F" : "#6A2BC4"} opacity={0.9}>{p.type}</text>
                </g>
              ))}
              {lay.layerLabels.map((p, t) => (
                <text key={`layer${t}`} x={p.x} y={p.y} textAnchor="middle" fontSize={12} fill="#6A2BC4" fontFamily="Rajdhani, sans-serif" fontWeight={700}>
                  {t < lay.layers - 1 ? `syndrome round ${t + 1}` : "final data readout"}</text>))}
              {lay.plaquettes.length > 0 && <>
                <text x={16} y={lay.H / 2} fontSize={11} fill="#54498F" transform={`rotate(-90 16 ${lay.H / 2})`} textAnchor="middle">left boundary</text>
                <text x={lay.W - 16} y={lay.H / 2} fontSize={11} fill="#54498F" transform={`rotate(90 ${lay.W - 16} ${lay.H / 2})`} textAnchor="middle">right boundary</text></>}
              {lay.data.map((q, i) => <circle key={i} cx={q.x} cy={q.y} r={5} fill="#9F86E8" />)}
              {edges.map((e) => {
                const g = lay.edge[e.id];
                if (g.kind !== "data" || lay.plaquettes.length) return null;
                return <line key={`l${e.id}`} x1={g.a.x} y1={g.a.y} x2={g.b!.x} y2={g.b!.y} stroke="#8E84BD" strokeWidth={2} style={{ pointerEvents: "none" }} />;
              })}
              {edges.map((e) => {
                const g = lay.edge[e.id];
                const on = chosen.includes(e.id);
                if (g.kind === "boundary") return <line key={`b${e.id}`} x1={g.x} y1={g.y} x2={g.b!.x} y2={g.b!.y} stroke={on ? "#0092BB" : "#8E84BD"} strokeWidth={on ? 4 : 2} strokeDasharray="5 4" style={{ pointerEvents: "none" }} />;
                if (g.kind === "time") return <line key={`t${e.id}`} x1={g.a.x} y1={g.a.y} x2={g.b!.x} y2={g.b!.y} stroke={on ? "#0092BB" : "#8E84BD"} strokeWidth={on ? 4 : 1.5} strokeDasharray="2 4" style={{ pointerEvents: "none" }} />;
                if (lay.plaquettes.length === 0) return <line key={`d${e.id}`} x1={g.a.x} y1={g.a.y} x2={g.b!.x} y2={g.b!.y} stroke={on ? "#0092BB" : "#8E84BD"} strokeWidth={on ? 4 : 2} style={{ pointerEvents: "none" }} />;
                return null;
              })}
              {Object.entries(lay.node).map(([k, p]) => {
                const id = Number(k), fired = events.has(id), left = fired && residual.has(id), cleared = fired && !residual.has(id) && chosen.length > 0;
                return (
                  <g key={k} style={{ pointerEvents: "none" }} aria-hidden="true" data-node={k} data-alarm={fired ? "1" : "0"}>
                    {fired && <circle cx={p.x} cy={p.y} r={19} fill="none" stroke={cleared ? "#0FA573" : "#E0489E"} strokeWidth={2.5} className={cleared ? "" : "pulse-dot"} style={{ transformBox: "fill-box", transformOrigin: "center" }} strokeDasharray={cleared ? "0" : "4 3"} />}
                    <rect x={p.x - 12} y={p.y - 12} width={24} height={24} rx={5} fill={left || (fired && !cleared) ? "#FF71CE" : cleared ? "#D9F8EC" : "#F3EDFF"} stroke={fired ? (cleared ? "#0FA573" : "#E0489E") : "#8E84BD"} strokeWidth={1.5} />
                    <text x={p.x} y={p.y + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill="#1B1446">{fired ? (cleared ? "✓" : "!") : lay.plaquettes.length ? k : lay.stab[id]}</text>
                  </g>
                );
              })}
              {edges.map((e) => {
                const g = lay.edge[e.id];
                const on = chosen.includes(e.id), mw = showMwpm && mwpmSet.has(e.id);
                return (
                  <g key={`h${e.id}`} className={canPlay ? "edge-target" : undefined} role="button" tabIndex={canPlay ? 0 : -1} aria-pressed={on} aria-label={label(e)} aria-disabled={!canPlay}
                     onClick={() => canPlay && flip(e.id)} onKeyDown={(ev) => { if (canPlay && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); flip(e.id); } }} data-edge={e.id}>
                    {mw && <circle cx={g.x} cy={g.y} r={R_HIT - 2} fill="none" stroke="#E07A1F" strokeWidth={3} strokeDasharray="3 3" />}
                    <circle className="hit" cx={g.x} cy={g.y} r={R_HIT} fill={on ? "#01CDFE" : "#FFFFFF"} fillOpacity={on ? 0.35 : 0.7} stroke={on ? "#0092BB" : "#8E84BD"} strokeWidth={on ? 3 : 1.5} />
                    <circle cx={g.x} cy={g.y} r={on ? 8 : 5} fill={on ? "#0092BB" : "#8E84BD"} />
                    {on && <path d={`M${g.x - 4} ${g.y - 4}l8 8M${g.x + 4} ${g.y - 4}l-8 8`} stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" aria-hidden="true" />}
                    {e.obs ? <circle cx={g.x} cy={g.y} r={R_HIT + 4} fill="none" stroke="#E39A00" strokeWidth={1.5} strokeDasharray="2 3" /> : null}
                    <title>{`${label(e)} · weight ${e.weight.toFixed(2)}`}</title>
                  </g>
                );
              })}
            </svg>
          </div>
          <div className="legend">
            <span><i style={{ background: "#FF71CE" }} />! defect (an alarm fired)</span><span><i style={{ background: "#D9F8EC", border: "1px solid #0FA573" }} />✓ defect matched by your correction</span>
            <span>✕ your correction</span><span>dashed lines leave the lattice through a boundary</span>
          </div>
          <Details title="Advanced Scientific Details: stabilizer types, logical operator, text description">
            <div className="legend">
              <span><i style={{ background: "#D9F5FF", border: "1px solid #0092BB" }} />Z-type stabilizer (decoded here)</span>
              <span><i style={{ background: "#DCCBFF", border: "1px solid #8F3FE0" }} />X-type stabilizer (not needed for this memory)</span>
              <span>dashed yellow ring: edge on the logical operator{res ? " · dashed orange ring: MWPM" : ""}</span>
            </div>
            {model && <p className="small"><strong>Model:</strong> {model.description}</p>}
            <p className="small">Defects (fired stabilizers): {inst.events.map((e: number) => `#${e} at (${inst.nodes[String(e)].join(", ")})`).join("; ") || "none"}. Each possible error is listed with the stabilizers it flips:</p>
            <ul className="small">{edges.map((e) => <li key={e.id}>{label(e)} — {chosen.includes(e.id) ? "selected" : "not selected"}</li>)}</ul>
          </Details>
        </Panel>
      </div>
      <div className="decoder-side">
        <Panel title="Your correction">
          <div className="metrics two">
            <Metric label="errors selected" value={chosen.length} />
            <Metric label="defects remaining (live)" value={preview.valid ? preview.residual.length : "n/a"} tone={preview.residual.length === 0 && chosen.length ? "good" : undefined} />
          </div>
          <p className="live-status" role="status">{live}</p>
          <div className="row">
            <button onClick={undo} disabled={!stack.length || !canPlay}><Icon name="undo" /> Undo</button>
            <button onClick={clear} disabled={!chosen.length || !canPlay}>Clear</button>
            <button className="primary" disabled={!canPlay || chosen.length === 0} onClick={submit}>Submit</button>
            {res && <button onClick={reset}><Icon name="reset" /> Try this puzzle again</button>}
          </div>
          <div className="row tight" role="group" aria-label="Instances">{insts.map((_, i) => <button key={i} aria-pressed={i === ix} className={`tab small ${i === ix ? "on" : ""}`} onClick={() => pickInstance(i)} aria-label={`instance ${i + 1}${solved[insts[i].id] ? " solved" : ""}`}>{solved[insts[i].id] ? "✔ " : ""}{i + 1}</button>)}</div>
          <Details title="Advanced Scientific Details: cost of your correction"><Metric label={String.raw`path cost $\sum_{e\in C}\ln\frac{1-p_e}{p_e}$`} value={f3(preview.path_cost, 2)} /><p className="muted small">The live check only tests the syndrome. Whether the logical qubit survived is a separate property, revealed when you submit.</p></Details>
        </Panel>
        {res && (
          <Panel title="Evaluation" accent={verdict === "success" ? "success" : verdict === "logical_failure" ? "warning" : "failure"}>
            <p role="status" className={verdict === "success" ? "ok" : verdict === "logical_failure" ? "warn" : "bad"}>
              <Icon name={verdict === "success" ? "check" : verdict === "logical_failure" ? "warn" : "cross"} />{" "}
              <strong>{{ invalid: "Invalid path — some chosen edges do not exist in this code.", remaining: mode === "reproduce" ? `Alarm not reproduced — ${res.residual?.length ?? "some"} defect(s) differ.` : `Syndrome not cleared — ${res.residual?.length ?? "some"} defect(s) remain.`,
                logical_failure: "Syndrome cleared, but the logical qubit was flipped — a logical failure.", success: mode === "reproduce" ? (res.success ? "Alarm pattern reproduced at minimum cost." : "Alarm reproduced, but with more error weight than necessary.") : "Syndrome cleared and the logical qubit preserved." }[verdict!]}</strong>
            </p>
            <div className="metrics two">
              <Metric label="syndrome cleared" value={res.clears_syndrome ? "yes" : "no"} tone={res.clears_syndrome ? "good" : "bad"} />
              <Metric label="logical state preserved" value={res.logically_correct ? "yes" : "no"} tone={res.logically_correct ? "good" : "bad"} />
            </div>
            {verdict === "logical_failure" && <p className="notice"><strong>Logical trap:</strong> every alarm is silent, yet your correction differs from the true error by a logical operator. A quiet syndrome is not a saved qubit.</p>}
            {res.reference_revealed?.hidden_error && ui.x_checks && (
              <Details open={mission!.id === "C5"} title="What your correction leaves behind: two silent corrections compared">
                <ResidualCompare inst={inst} ui={ui} revealed={res.reference_revealed} chosen={res.chosen ?? chosen} />
              </Details>
            )}
            <Details title="Advanced Scientific Details: compare with the matching decoder">
              <div className="metrics">
                <Metric label="valid edges" value={res.valid ? "yes" : "no"} />
                <Metric label="your cost / MWPM cost" value={`${f3(res.path_cost, 2)} / ${f3(res.mwpm_cost, 2)}`} />
                <Metric label="MWPM decoder" value={res.mwpm_logical_correct ? "correct" : "failed"} tone={res.mwpm_logical_correct ? "good" : "bad"} />
              </div>
              <div className="row"><button onClick={() => setShowMwpm((v) => !v)} aria-pressed={showMwpm}>{showMwpm ? "Hide" : "Show"} the MWPM correction</button></div>
              <p className="muted small">True error flipped the logical qubit: {res.reference_revealed.hidden_logical_flip ? "yes" : "no"}. MWPM chose edges [{res.reference_revealed.mwpm_edges.join(", ")}].
                {res.reference_revealed.logical_trap && ` A syndrome-clearing but logically wrong alternative: [${res.reference_revealed.logical_trap.join(", ")}].`}
                {res.reference_revealed.equivalent && ` An equivalent correct correction: [${res.reference_revealed.equivalent.join(", ")}].`} Any correction in the right logical class is accepted: you do not have to match MWPM.</p>
              {res.reference_revealed.class_probabilities && <p className="muted small">Exact class posterior: logical-class 0 → {f3(res.reference_revealed.class_probabilities["0"], 3)}, class 1 → {f3(res.reference_revealed.class_probabilities["1"], 3)}.</p>}
              <p className="muted small"><ScientificText text={String.raw`Edge weights are $w_e=\ln\frac{1-p_e}{p_e}$ under this model; matching minimises the total weight, which is the most likely error only for independent edge errors.`} /></p>
            </Details>
          </Panel>
        )}
        {last && last.instance && <ResultPanel outcome={last} />}
        {done && <Panel accent="success"><p className="ok"><Icon name="check" /> All instances solved — finish the mission from the analysis panel.</p></Panel>}
      </div>
    </div>
  );
}
