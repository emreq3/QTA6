import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { defaultApiBase } from "./config";
import { useOptionalSettings } from "./settings";
import { axesOfPerformance, challengeSeconds, earnedBadges, evaluatePerformance, totalXp, type Performance } from "./progression";
// the validator and the generated schema (~90 kB) are a separate chunk, loaded with the campaign data, so the opening is not delayed
const loadValidator = () => import("./validate");
import { fidelity as circuitFidelity, simulate, type Gate } from "./circuitSim";
import type { Campaign } from "./generated/campaign";
import { LESSON_KEY, lessonFromLocation, sampleCount, type Lesson } from "./lessonLink";
import {
  applyVariant, canAfford, canGo, charge, creditCost, decodingEfficiency, gradeLive, scenarioCount, scenarioFor, DEMO_IDS, DEMO_KEY, emptyProgress, evaluateCorrection, evaluateTriage, isUnlocked, loadProgress, newWallet, outcomeUnits,
  safeStorage, saveProgress, SAVE_KEY, validateProgress, type GameState, type Json, type Progress, type Wallet,
} from "./engine";
import { applySave, type ParsedSave } from "./saveFile";
import { evaluatePuzzle, puzzleScore } from "./puzzle";
import type { Op } from "./qsim";

export interface Run { key: string; outcome: Json; n: number }
/** What the player gets for a finished mission: the three-axis performance, the stars, Quantum XP and anything newly earned or opened. */
export interface Reward extends Performance {
  xpBefore: number; xpAfter: number; newBadges: string[]; newRegions: string[];
  challenge: { on: boolean; done: boolean; seconds: number; limit: number };
}
export type Mode = "campaign" | "demo" | "lesson";
export type ApiState = "unknown" | "online" | "offline" | "disabled";

interface Ctx {
  data: Campaign | null;
  error: string | null;
  /** Missions withheld at load because their data failed the generated schema (the rest of the campaign stays playable). */
  dataIssues: { id: string; title: string; errors: string[] }[];
  apiBase: string | null;
  apiState: ApiState;
  apiAvailable: boolean;
  recheckApi: (base?: string | null) => Promise<boolean>;
  state: GameState;
  /** "campaign", the curated Quick Demo, or a lesson opened from a shared link. `progress` below is always the progress of the CURRENT mode;
   *  the others are never touched. */
  mode: Mode;
  /** The lesson link this session was opened with (null: none). */
  lesson: Lesson | null;
  /** The sample a workspace opens on (0-based; set by a lesson link, otherwise null). */
  startSample: number | null;
  progress: Progress;
  campaignProgress: Progress;
  demoProgress: Progress;
  mission: Json | null;
  wallet: Wallet | null;
  history: Run[];
  last: Json | null;
  solved: Record<string, boolean>;
  notice: string | null;
  setNoticeText: (s: string | null) => void;
  lastSpend: { n: number; credits: number; units: Record<string, number> } | null;
  go: (to: GameState) => void;
  selectMission: (id: string) => void;
  begin: () => void;
  run: (key: string) => Json | null;
  submitCorrection: (instanceId: string, chosen: number[]) => Json | null;
  submitDiagnosis: (selected: string[]) => Json | null;
  /** Alarm triage (D7): label every suspect fault as inconsistent / real / phantom; judged against the exact fault injection shipped with the mission. */
  submitTriage: (labels: Record<string, string>) => Json | null;
  /** Circuit puzzles (side operations): check the player's circuit against one target of the mission with an exact state-vector simulation. */
  submitCircuit: (instanceId: string, ops: Op[]) => Json | null;
  /** Circuit Workshop (A8, kind "circuit"): two-qubit gate list against a target Bell state. */
  submitGateCircuit: (instanceId: string, gates: Gate[]) => Json | null;
  /** Hints opened in this attempt (they never change a result). */
  hintsUsed: number;
  noteHint: () => void;
  /** When the current attempt's workspace opened. */
  attemptStartedAt: number | null;
  continuePlaying: () => void;
  finish: () => void;
  restart: () => void;
  leaveMission: () => void;
  resetCampaign: () => void;
  resetDemo: () => void;
  /** Loads a validated save file (see saveFile.ts): merge keeps the best of both, replace makes the file the new save. Campaign and Quick Demo are written separately. */
  importSave: (s: ParsedSave, mode: "merge" | "replace") => void;
  startDemo: () => void;
  setDifficulty: (d: Progress["difficulty"]) => void;
  isUnlocked: (m: Json) => boolean;
  /** Optional timed challenge for the current mission (off by default; never required, no time pressure in training mode). */
  challenge: boolean;
  challengeStartedAt: number | null;
  setChallenge: (on: boolean) => void;
  /** The reward of the mission that was just completed (null until then). */
  reward: Reward | null;
}

const GameContext = createContext<Ctx | null>(null);
export const useGame = (): Ctx => {
  const c = useContext(GameContext);
  if (!c) throw new Error("useGame outside GameProvider");
  return c;
};

export function correctionFeedback(res: Json): Json {
  const refs = ["research/05_error_correction.md", "research/06_surface_code_decoders.md"];
  if (!res.valid) return { plain: "Some chosen edges are not allowed in this code.", scientific: "Only edges of the decoding graph are valid.", math: "", refs };
  const plain = res.logically_correct
    ? "Success: the syndrome is cleared and the logical qubit is preserved."
    : res.clears_syndrome
      ? "The syndrome is cleared but the logical state is damaged: your correction differs from the true error by a logical operator, which no stabilizer can detect."
      : "The correction leaves defects, so the syndrome is not cleared.";
  return {
    plain,
    scientific: `Path cost ${res.path_cost.toFixed(2)} vs MWPM reference ${res.mwpm_cost.toFixed(2)}; MWPM was ${res.mwpm_logical_correct ? "right" : "wrong"} on this instance. Corrections equivalent up to stabilizers are all accepted.`,
    math: String.raw`Edge weight $w_e=\ln\frac{1-p_e}{p_e}$. The correction $C$ preserves the logical qubit iff $\bigoplus_{e\in C}o_e=o_{\mathrm{true}}$ (the parity of observable flips along the chosen edges matches the true flip).`,
    refs,
  };
}

const lessonStore = (): Storage | null => { try { return typeof sessionStorage === "undefined" ? null : sessionStorage; } catch { return null; } };

export function GameProvider({ children, dataUrl = "data/campaign.json", initialData, lesson: lessonProp }: { children: ReactNode; dataUrl?: string; initialData?: Json; lesson?: Lesson | null }) {
  const sfx = useOptionalSettings()?.sfx ?? (() => undefined);
  const sfxTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => { sfxTimers.current.forEach(clearTimeout); }, []); // no sound is scheduled after the provider is gone
  const later = (ms: number, fn: () => void) => { sfxTimers.current.push(setTimeout(fn, ms)); };
  const [data, setData] = useState<Json | null>(initialData ?? null);
  const [error, setError] = useState<string | null>(null);
  const [dataIssues, setDataIssues] = useState<Ctx["dataIssues"]>([]);
  const [apiBase, setApiBase] = useState<string | null>(() => defaultApiBase());
  const [apiState, setApiState] = useState<ApiState>(() => (defaultApiBase() === null ? "disabled" : "unknown"));
  const [state, setState] = useState<GameState>("main_menu");
  const [campaignProgress, setCampaign] = useState<Progress>(() => loadProgress());
  const [demoProgress, setDemo] = useState<Progress>(() => loadProgress(safeStorage(), DEMO_KEY));
  const [lessonProgress, setLessonProgress] = useState<Progress>(() => loadProgress(lessonStore(), LESSON_KEY));
  const [lesson] = useState<Lesson | null>(() => (lessonProp === undefined ? lessonFromLocation() : lessonProp));
  const [startSample, setStartSample] = useState<number | null>(null);
  const [mode, setMode] = useState<Mode>("campaign");
  const [mission, setMission] = useState<Json | null>(null);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [history, setHistory] = useState<Run[]>([]);
  const [last, setLast] = useState<Json | null>(null);
  const [solved, setSolved] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [lastSpend, setLastSpend] = useState<Ctx["lastSpend"]>(null);
  const [challenge, setChallengeState] = useState(false);
  const [challengeStartedAt, setChallengeStartedAt] = useState<number | null>(null);
  const challengeRef = useRef<{ on: boolean; startedAt: number | null }>({ on: false, startedAt: null });
  const [reward, setReward] = useState<Reward | null>(null);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [attemptStartedAt, setAttemptStartedAt] = useState<number | null>(null);

  // Synchronous mirrors of the authoritative game state. React state updates are batched, so two calls in the same tick
  // (double click, key repeat, an animation callback firing twice) would otherwise both read the stale snapshot and
  // both execute / both charge. All guards read these refs, which are updated before anything else happens.
  const stateRef = useRef<GameState>("main_menu");
  const modeRef = useRef<Mode>("campaign");
  const progress = mode === "demo" ? demoProgress : mode === "lesson" ? lessonProgress : campaignProgress;
  /** Writes go to the progress of the mode the player is in *right now* (read from the ref, so a late callback can never write to the other save). */
  const setProgress = (fn: (p: Progress) => Progress) => (modeRef.current === "demo" ? setDemo(fn) : modeRef.current === "lesson" ? setLessonProgress(fn) : setCampaign(fn));
  const setModeBoth = (m: Mode) => { modeRef.current = m; setMode(m); };
  const walletRef = useRef<Wallet | null>(null);
  const missionRef = useRef<Json | null>(null);
  const solvedRef = useRef<Record<string, boolean>>({});
  const nRef = useRef(0);
  const setS = (s: GameState) => { stateRef.current = s; setState(s); };
  const setW = (w: Wallet | null) => { walletRef.current = w; setWallet(w); };
  const setSolvedBoth = (v: Record<string, boolean>) => { solvedRef.current = v; setSolved(v); };
  // verified variants: one file per district, fetched the first time a mission of that district is opened (never blocks play: until it
  // arrives the original scenario is used, which is also what a first attempt plays)
  const variantsRef = useRef<Record<string, Json[]>>({});
  const variantFiles = useRef<Record<string, true>>({});
  const scenarioRef = useRef<Record<string, number>>({});
  const variantLoads = useRef<Record<string, Promise<void>>>({});
  /** Resolves when the district's variants are in (or could not be loaded: the original is played then). */
  const loadVariants = (m: Json): Promise<void> => {
    const file: string | undefined = m?.variants_file;
    if (!file || typeof fetch !== "function") return Promise.resolve();
    if (variantFiles.current[file]) return variantLoads.current[file] ?? Promise.resolve();
    variantFiles.current[file] = true;
    try {
      return (variantLoads.current[file] = Promise.all([fetch(file).then((r) => (r.ok ? r.json() : null)), loadValidator()]).then(([j, { missionErrors }]) => {
        if (!j?.missions) return;
        for (const [id, vs] of Object.entries<Json[]>(j.missions)) {
          const base = data?.missions.find((x: Json) => x.id === id);
          // a variant is only used if the mission it produces passes the same schema as the original
          if (base) variantsRef.current[id] = vs.filter((v, i) => missionErrors(applyVariant(base, v, i + 1)).length === 0);
        }
      }).catch(() => undefined));
    } catch { return Promise.resolve(); /* no network layer (tests): originals only */ }
  };
  const scenario = (m: Json, index: number): Json => {
    const vs = variantsRef.current[m.id];
    const i = index > 0 && vs && vs[index - 1] ? index : 0;
    scenarioRef.current[m.id] = i;
    return applyVariant(m, i ? vs![i - 1] : null, i);
  };

  useEffect(() => {
    if (initialData) return;
    let live = true;
    fetch(dataUrl).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`campaign data HTTP ${r.status}`))))
      .then(async (j) => {
        const { validateCampaign } = await loadValidator();
        if (!live) return;
        const v = validateCampaign(j); // the data contract generated from the Python models
        if (v.fatal.length) { setError(`campaign data failed validation: ${v.fatal.slice(0, 3).join("; ")}`); return; }
        setDataIssues(v.withheld);
        if (v.withheld.length) console.warn("missions withheld by data validation", v.withheld);
        setData(v.data);
      }).catch((e) => { if (live) setError(String(e)); });
    return () => { live = false; };
  }, [dataUrl, initialData]);

  const recheckApi = useCallback(async (base: string | null = apiBase): Promise<boolean> => {
    if (base === null) { setApiBase(null); setApiState("disabled"); return false; }
    setApiBase(base);
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 2000);
    try {
      const r = await fetch(`${base}/api/health`, { signal: ctl.signal });
      const ok = r.ok && !!(await r.json())?.status;
      setApiState(ok ? "online" : "offline");
      return ok;
    } catch {
      setApiState("offline"); // one quiet probe; no retry loop
      return false;
    } finally { clearTimeout(timer); }
  }, [apiBase]);
  // No probe at startup: only the Sandbox needs the optional API, and it probes once when it opens (a failed probe on a plain static server would
  // otherwise put a network error into the console of every game session).

  useEffect(() => saveProgress(campaignProgress), [campaignProgress]);
  useEffect(() => saveProgress(demoProgress, safeStorage(), false, DEMO_KEY), [demoProgress]);
  useEffect(() => saveProgress(lessonProgress, lessonStore(), true, LESSON_KEY), [lessonProgress]);
  useEffect(() => { // multi-tab: adopt a valid save written by another tab (a reset in one tab wins everywhere)
    const onStorage = (e: StorageEvent) => {
      if (e.key !== SAVE_KEY && e.key !== null) return;
      try { const raw = safeStorage()?.getItem(SAVE_KEY); setCampaign(raw ? validateProgress(JSON.parse(raw)) : emptyProgress()); } catch { /* ignore corrupt writes */ }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const go = useCallback((to: GameState) => {
    if (!canGo(stateRef.current, to)) { console.error(`illegal transition ${stateRef.current} -> ${to}`); return; }
    if (to === "main_menu") { modeRef.current = "campaign"; setMode("campaign"); } // leaving the demo hub for the menu always ends the demo mode
    setS(to);
  }, []);
  /** The Quick Demo has no unlock chain: its six curated missions are all open. The campaign keeps its own prerequisites. */
  const isOpen = (m: Json) => (modeRef.current === "demo" ? DEMO_IDS.includes(m.id) : modeRef.current === "lesson" ? m.id === lesson?.mission : isUnlocked(campaignProgress, m));

  const resetAttempt = (m: Json | null) => {
    setHintsUsed(0); setAttemptStartedAt(null);
    setW(m ? newWallet(m) : null); setHistory([]); setLast(null); setSolvedBoth({}); setNotice(null); setLastSpend(null); nRef.current = 0; gatesRef.current = {};
    setReward(null);
  };
  const restartChallengeClock = () => { const t = challengeRef.current.on ? Date.now() : null; challengeRef.current.startedAt = t; setChallengeStartedAt(t); };
  const setChallenge = (on: boolean) => { challengeRef.current = { on, startedAt: null }; setChallengeState(on); setChallengeStartedAt(null); };

  const selectMission = (id: string) => {
    const m = data?.missions.find((x: Json) => x.id === id);
    if (!m || !isOpen(m)) { setNotice(`Mission ${id} is locked`); return; }
    if (!canGo(stateRef.current, "mission_briefing")) return;
    setS("mission_briefing");
    void loadVariants(m);
    const ls = modeRef.current === "lesson" ? lesson : null;
    const p = modeRef.current === "campaign" ? campaignProgress : null;
    const done = p ? (p.completed[m.id]?.attempts ?? 0) + (p.failures[m.id] ?? 0) : 0; // the Quick Demo always plays the documented original
    const played = scenario(m, ls ? ls.variant : scenarioFor(m, done)); // a lesson plays exactly the linked scenario
    if (ls && ls.variant > 0 && played.variant?.index !== ls.variant) setNotice(`Variant ${ls.variant} of ${m.id} does not exist; the original scenario is played.`);
    setStartSample(ls ? Math.min(ls.sample - 1, sampleCount(played) - 1) : null);
    missionRef.current = played; setMission(played); resetAttempt(played);
    setChallenge(false); // the timed challenge is opt-in for every mission
  };
  // a lesson link: once the data (and, for a variant, the district's verified variants) are in, open the linked mission's briefing
  const lessonStarted = useRef(false);
  useEffect(() => {
    if (!data || !lesson || lessonStarted.current) return;
    lessonStarted.current = true;
    const m = data.missions.find((x: Json) => x.id === lesson.mission);
    if (!m) { setNotice(`The lesson link names mission ${lesson.mission}, which does not exist.`); return; }
    void (lesson.variant > 0 ? loadVariants(m) : Promise.resolve()).then(() => {
      if (stateRef.current !== "main_menu") return; // the player already went elsewhere
      setModeBoth("lesson");
      setS("district_selection");
      selectMission(m.id);
    });
  }, [data, lesson]); // eslint-disable-line react-hooks/exhaustive-deps
  const begin = () => { if (walletRef.current) { restartChallengeClock(); go("strategy_configuration"); setAttemptStartedAt(Date.now()); } };
  const noteHint = () => setHintsUsed((n) => n + 1);

  const reject = (msg: string): null => { setNotice(msg); sfx("invalid"); return null; };

  /** Atomically (a) validate (b) charge (c) record. Re-entrancy safe: the state flips before any other work. */
  const execute = (key: string, build: () => { out: Json; units: Record<string, number> } | string): Json | null => {
    const m = missionRef.current, w = walletRef.current;
    if (!m || !w || stateRef.current !== "strategy_configuration") return reject("Start the mission first.");
    const built = build();
    if (typeof built === "string") return reject(built);
    let credits: number;
    try { credits = creditCost(built.units); } catch (e) { return reject(String(e instanceof Error ? e.message : e)); }
    const err = canAfford(w, built.units, credits);
    if (err) return reject(err);
    setS("experiment_execution"); // lock: any second call in this tick is refused above
    setW(charge(w, built.units, credits));
    setNotice(null);
    nRef.current += 1;
    const n = nRef.current;
    setLastSpend({ n, credits, units: built.units });
    setHistory((h) => [...h, { key, outcome: built.out, n }]);
    setLast(built.out);
    setS("scientific_analysis");
    sfx("execute"); later(140, () => sfx("spend")); later(420, () => sfx(built.out.success ? "expSuccess" : "expFail"));
    return built.out;
  };

  const run = (key: string): Json | null => {
    const m = missionRef.current;
    if (!m) return reject("Start the mission first.");
    return execute(key, () => {
      const out = m.outcomes[key];
      if (!out) return `Action '${key}' is not part of this mission's executed action space`;
      if (out.feasible === false) return out.reason ?? "infeasible action";
      let result = out;
      if (m.kind === "repetition") {
        const s: Record<string, boolean> = { ...solvedRef.current, [out.instance]: !!out.success || !!solvedRef.current[out.instance] };
        setSolvedBoth(s);
        const req = m.ui.instances.filter((i: Json) => i.required).map((i: Json) => i.id);
        result = { ...out, mission_success: req.every((i: string) => s[i]) };
      }
      return { out: result, units: outcomeUnits(m, out) };
    });
  };

  const submitCorrection = (instanceId: string, chosen: number[]): Json | null => {
    const m = missionRef.current;
    if (!m) return null;
    return execute(`decode:${instanceId}`, () => {
      const inst = m.ui.instances.find((i: Json) => i.id === instanceId);
      const ref = m.reference.instances.find((i: Json) => i.id === instanceId);
      if (!inst || !ref) return `unknown instance ${instanceId}`;
      const ev = evaluateCorrection(inst.edges, inst.events, chosen, ref.hidden_logical_flip);
      const mode = m.ui.mode;
      const res: Json = { ...ev, mwpm_cost: ref.mwpm_cost, mwpm_logical_correct: ref.mwpm_logical === ref.hidden_logical_flip, instance: instanceId };
      res.success = mode === "reproduce" ? ev.valid && ev.clears_syndrome && (ev.path_cost ?? 1e9) <= ref.mwpm_cost + 1e-9 : ev.valid && !!ev.logically_correct;
      const eff = decodingEfficiency(ev.valid, ev.path_cost, ref.mwpm_cost);
      res.efficiency = res.success ? Math.round(eff * 1e4) / 1e4 : null;
      res.score = gradeLive(res.success, eff);
      res.explanation = correctionFeedback(res);
      res.reference_revealed = { hidden_logical_flip: ref.hidden_logical_flip, mwpm_edges: ref.mwpm_edges, equivalent: ref.equivalent_correct_example,
                                 logical_trap: ref.syndrome_clearing_but_logically_wrong_example, class_probabilities: ref.class_probabilities,
                                 hidden_error: ref.hidden_error, paths: ref.paths };
      res.chosen = chosen;
      const s: Record<string, boolean> = { ...solvedRef.current, [instanceId]: !!res.success || !!solvedRef.current[instanceId] };
      setSolvedBoth(s);
      res.mission_success = m.ui.instances.map((i: Json) => i.id).every((i: string) => s[i]);
      return { out: res, units: {} };
    });
  };

  const submitTriage = (labels: Record<string, string>): Json | null => {
    const m = missionRef.current;
    if (!m) return null;
    return execute("triage", () => {
      let r;
      try { r = evaluateTriage(m.reference.labels, labels); } catch (e) { return String(e instanceof Error ? e.message : e); }
      return {
        units: {}, out: {
          ...r, result_kind: "exact_numerical", revealed: { labels: m.reference.labels, reasons: m.reference.reasons },
          explanation: {
            plain: r.success ? "Every suspect is labelled correctly." : `${r.correct} of ${r.total} labels are right. A sentinel alarm does not prove that the data is damaged, and a fault in the checking circuitry can still corrupt it.`,
            scientific: "Each suspect was injected into the circuit as a single Pauli fault and simulated exactly; the data counts as intact when its state in the fired-syndrome branch matches the intended state.",
            math: String.raw`$F=|\langle\psi|\phi_s\rangle|^2$ with $|\phi_s\rangle$ the normalised data state in the ancilla pattern $s$ produced by the fault.`, refs: ["research/03_error_detection.md"],
          },
        },
      };
    });
  };

  const submitGateCircuit = (instanceId: string, gates: Gate[]): Json | null => {
    const m = missionRef.current;
    if (!m) return null;
    return execute(`circuit:${instanceId}`, () => {
      const inst = m.ui.instances.find((i: Json) => i.id === instanceId);
      const ref = m.reference.instances.find((i: Json) => i.id === instanceId);
      if (!inst || !ref) return `unknown instance ${instanceId}`;
      const f = circuitFidelity(simulate(gates), inst.target);
      const limit: number = inst.max_gates ?? m.ui.max_gates; // the limit belongs to the target (4 for |Psi->, 3 for the others)
      const success = f >= m.ui.fidelity_goal && gates.length <= limit;
      const res: Json = { instance: instanceId, gates, fidelity: f, gates_used: gates.length, reference_gates: ref.solution.length, success,
        score: gradeLive(success, Math.min(1, ref.solution.length / Math.max(1, gates.length))), result_kind: "browser_exact",
        conditions: [{ id: "target", text: String.raw`Fidelity with the target $\ge ${m.ui.fidelity_goal}$`, met: f >= m.ui.fidelity_goal, value: `yours: ${(100 * f).toFixed(2)}%` },
                     { id: "gates", text: `At most ${limit} gates for this target`, met: gates.length <= limit, value: `yours: ${gates.length}` }],
        explanation: { plain: success ? "The circuit prepares the target state." : f > 0.49 ? "Close: part of the target is there, but a gate is missing or in the wrong order." : "The circuit prepares a different state: check which gate makes the superposition and which one entangles.",
          scientific: "H creates a superposition, CNOT turns a superposition of the control into entanglement, X flips a bit and Z flips the sign of |1>. Gate order matters: they do not commute.",
          math: String.raw`$|\Phi^\pm\rangle=(|00\rangle\pm|11\rangle)/\sqrt2$, $|\Psi^\pm\rangle=(|01\rangle\pm|10\rangle)/\sqrt2$; fidelity $F=|\langle\mathrm{target}|\psi\rangle|^2$.`, refs: ["research/02_quantum_foundations.md"] } };
      const s: Record<string, boolean> = { ...solvedRef.current, [instanceId]: success || !!solvedRef.current[instanceId] };
      setSolvedBoth(s);
      res.mission_success = m.ui.instances.map((i: Json) => i.id).every((i: string) => s[i]);
      return { out: res, units: {} };
    });
  };

  const submitDiagnosis = (selected: string[]): Json | null => {
    const m = missionRef.current;
    if (!m) return null;
    return execute("diagnose", () => {
      const cons: Record<string, boolean> = m.reference.consistent;
      const truth = Object.keys(cons).filter((k) => cons[k]);
      const tp = selected.filter((s) => cons[s]).length;
      const precision = selected.length ? tp / selected.length : 0;
      const recall = truth.length ? tp / truth.length : 1;
      const ok = selected.length === truth.length && tp === truth.length;
      return {
        units: {}, out: {
          precision, recall, success: ok, score: gradeLive(ok, 1),
          revealed: { hidden_fault: m.reference.hidden_fault_id, hidden_outcome: m.reference.hidden_outcome, syndromes: m.reference.syndromes },
          explanation: {
            plain: ok ? "Every location whose fault flips exactly the fired checks is consistent with the alarm." : "Some selected locations do not produce this syndrome, or some consistent locations were missed.",
            scientific: "A fault flips a check iff it anticommutes with that check's flow at that spacetime location.",
            math: String.raw`Syndrome bit $s_j=1$ iff the propagated fault has an $X$ or $Y$ component on ancilla $j$ (it flips that ancilla's $Z$-basis readout).`, refs: ["research/03_error_detection.md"],
          },
        },
      };
    });
  };

  const gatesRef = useRef<Record<string, number>>({});
  const submitCircuit = (instanceId: string, ops: Op[]): Json | null => {
    const m = missionRef.current;
    if (!m) return null;
    return execute(`circuit:${instanceId}`, () => {
      const inst = (m.ui.instances as Json[]).find((i) => i.id === instanceId);
      if (!inst) return `unknown target ${instanceId}`;
      if (ops.length === 0) return "Place at least one gate on the wire first.";
      const r = evaluatePuzzle(m.ui.n_qubits, ops, inst);
      const s: Record<string, boolean> = { ...solvedRef.current, [instanceId]: r.solved || !!solvedRef.current[instanceId] };
      setSolvedBoth(s);
      if (r.solved) gatesRef.current = { ...gatesRef.current, [instanceId]: Math.min(gatesRef.current[instanceId] ?? 1e9, r.gates) };
      const req = (m.ui.instances as Json[]).filter((i) => i.required !== false);
      const done = req.filter((i) => s[i.id]);
      const gatesTotal = done.reduce((a, i) => a + (gatesRef.current[i.id] ?? 0), 0), parTotal = done.reduce((a, i) => a + i.par, 0);
      const waste = r.redundant > 0 ? ` ${r.redundant} gate pair${r.redundant === 1 ? " cancels itself" : "s cancel themselves"}: that is wasted work.` : "";
      const out: Json = {
        ...r, instance: instanceId, result_kind: "live_exact", success: r.solved, score: puzzleScore(r), mission_success: req.every((i) => s[i.id]),
        gates_total: gatesTotal, par_total: parTotal, gates_over_par: done.reduce((a, i) => a + Math.max(0, (gatesRef.current[i.id] ?? 0) - i.par), 0),
        explanation: {
          plain: r.solved ? `Target reached with ${r.gates} gate${r.gates === 1 ? "" : "s"} (par ${r.par}).${r.gates > r.par ? " A shorter circuit exists." : " That is the shortest possible."}${waste}`
            : `Fidelity ${(100 * r.fidelity).toFixed(2)} %: not yet the target state.${r.correlations ? ` Correlations: ZZ = ${r.correlations.ZZ.toFixed(3)}, XX = ${r.correlations.XX.toFixed(3)}.` : ""}`,
          scientific: "The state after your gates is computed exactly (a state vector, no sampling). Success needs |<target|state>|^2 >= 0.9999; global phase is unobservable and ignored.",
          math: String.raw`$F=|\langle\psi_{\mathrm{target}}|\psi\rangle|^2$; par is the exhaustive minimum number of gates over $\{H,X,Y,Z,S,T,\mathrm{CNOT}\}$ (computed with Qiskit).`, refs: ["research/02_circuits_and_noise.md"],
        },
      };
      return { out, units: {} };
    });
  };

  const continuePlaying = () => { if (stateRef.current === "scientific_analysis") go("strategy_configuration"); };

  const finish = () => {
    const m = missionRef.current;
    if (stateRef.current !== "scientific_analysis" || !m) return;
    const lastOut = last;
    if (!lastOut) return;
    const multi = m.kind === "decoding" || m.kind === "repetition" || m.kind === "puzzle" || m.kind === "circuit";
    const ok = multi ? !!lastOut.mission_success : !!lastOut.success;
    if (multi && !ok) { go("strategy_configuration"); return; }
    const perf = evaluatePerformance(m, lastOut, walletRef.current, history.length, ok);
    const limit = challengeSeconds(m.difficulty);
    const seconds = challengeRef.current.startedAt ? (Date.now() - challengeRef.current.startedAt) / 1000 : 0;
    const challengeDone = ok && challengeRef.current.on && seconds <= limit;
    if (ok && data) {
      const rec0 = progress.completed[m.id];
      const axes = (rec0?.axes ?? 0) | axesOfPerformance(perf);
      const after: Progress = { ...progress, completed: { ...progress.completed, [m.id]: { best_score: Math.max(rec0?.best_score ?? 0, lastOut.score ?? 0), attempts: (rec0?.attempts ?? 0) + 1, axes, ...(rec0?.challenge || challengeDone ? { challenge: true } : {}) } } };
      const had = new Set(earnedBadges(data, progress).map((b) => b.id));
      const openRegion = (pr: Progress) => new Set((data.missions as Json[]).filter((x) => (mode === "demo" ? DEMO_IDS.includes(x.id) : isUnlocked(pr, x))).map((x) => x.district));
      const regionsBefore = openRegion(progress);
      setReward({
        ...perf, xpBefore: totalXp(data, progress), xpAfter: totalXp(data, after), challenge: { on: challengeRef.current.on, done: challengeDone, seconds, limit },
        newBadges: earnedBadges(data, after).map((b) => b.id).filter((id) => !had.has(id)),
        newRegions: mode === "demo" ? [] : [...openRegion(after)].filter((d) => !regionsBefore.has(d)),
      });
    }
    setProgress((p) => {
      const rec = p.completed[m.id] ?? { best_score: 0, attempts: 0 };
      const next = { ...rec, attempts: rec.attempts + 1, best_score: ok ? Math.max(rec.best_score, lastOut.score ?? 0) : rec.best_score, ...(ok ? { axes: (rec.axes ?? 0) | axesOfPerformance(perf) } : {}), ...(rec.challenge || challengeDone ? { challenge: true } : {}) };
      if (!ok) return { ...p, failures: { ...p.failures, [m.id]: (p.failures[m.id] ?? 0) + 1 } };
      return { ...p, completed: { ...p.completed, [m.id]: next }, tutorial_done: p.tutorial_done || m.id === "A4" };
    });
    go(ok ? "mission_success" : "mission_failure");
  };

  const restart = () => {
    const cur = missionRef.current;
    if (!cur) return;
    // a new attempt deals the next verified variant (campaign only), so a memorised answer does not carry over
    const base = data?.missions.find((x: Json) => x.id === cur.id) ?? cur;
    const m = modeRef.current !== "campaign" || scenarioCount(base) < 2 ? cur : scenario(base, ((scenarioRef.current[cur.id] ?? 0) + 1) % scenarioCount(base));
    missionRef.current = m; setMission(m);
    resetAttempt(m);
    setAttemptStartedAt(Date.now());
    const st = stateRef.current;
    if (st === "mission_success" || st === "mission_failure" || st === "scientific_analysis") { restartChallengeClock(); setS("strategy_configuration"); }
  };

  /** Leave the current mission for the map (confirmation is the UI's job); attempt state is dropped. */
  const leaveMission = () => {
    const cur = stateRef.current;
    if (cur === "mission_briefing" || cur === "mission_success" || cur === "mission_failure" || cur === "replay") setS("district_selection");
    else if (cur === "strategy_configuration") { setS("mission_briefing"); setS("district_selection"); }
    else if (cur === "scientific_analysis") { setS("strategy_configuration"); setS("mission_briefing"); setS("district_selection"); }
    missionRef.current = null; setMission(null); resetAttempt(null);
  };

  const resetCampaign = () => {
    const fresh = emptyProgress();
    setCampaign(fresh);
    saveProgress(fresh, safeStorage(), true); // an explicit reset replaces the stored save instead of merging
    setModeBoth("campaign");
    missionRef.current = null; setMission(null); resetAttempt(null); setS("main_menu");
  };
  /** Clears only the Quick Demo progress; the campaign save is untouched. */
  const resetDemo = () => { const fresh = emptyProgress(); setDemo(fresh); saveProgress(fresh, safeStorage(), true, DEMO_KEY); };
  const importSave = (s: ParsedSave, mode: "merge" | "replace") => {
    if (s.campaign) { const next = applySave(campaignProgress, s.campaign, mode); setCampaign(next); saveProgress(next, safeStorage(), true); }
    if (s.demo) { const next = applySave(demoProgress, s.demo, mode); setDemo(next); saveProgress(next, safeStorage(), true, DEMO_KEY); }
  };
  const startDemo = () => {
    if (stateRef.current !== "main_menu") return;
    setModeBoth("demo");
    go("district_selection");
  };
  const setDifficulty = (d: Progress["difficulty"]) => setCampaign((p) => ({ ...p, difficulty: d }));
  const unlocked = useCallback((m: Json) => (mode === "demo" ? DEMO_IDS.includes(m.id) : mode === "lesson" ? m.id === lesson?.mission : isUnlocked(campaignProgress, m)), [mode, campaignProgress, lesson]);

  const value = useMemo<Ctx>(() => ({
    data, error, dataIssues, apiBase, apiState, apiAvailable: apiState === "online", recheckApi, state, mode, lesson, startSample, progress, campaignProgress, demoProgress, mission, wallet, history, last, solved, notice, setNoticeText: setNotice, lastSpend,
    go, selectMission, begin, run, submitCorrection, submitDiagnosis, submitTriage, submitCircuit, submitGateCircuit, hintsUsed, noteHint, attemptStartedAt, continuePlaying, finish, restart, leaveMission, resetCampaign, resetDemo, importSave, startDemo, setDifficulty, isUnlocked: unlocked,
    challenge, challengeStartedAt, setChallenge, reward,
  }), [challenge, challengeStartedAt, reward, hintsUsed, attemptStartedAt, data, error, dataIssues, apiBase, apiState, recheckApi, state, mode, lesson, startSample, progress, campaignProgress, demoProgress, mission, wallet, history, last, solved, notice, lastSpend, go, unlocked]); // eslint-disable-line react-hooks/exhaustive-deps

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}
