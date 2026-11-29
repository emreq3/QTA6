// Narrative layer of QTA6. Everything here is ORIGINAL fiction written for this project. Quantum City is a work of science fiction:
// contemporary quantum computers do not run cities. The physics behind each mission is real (see the scientific documentation);
// the characters and events are not. Mission data (numbers, outcomes) never comes from this file.

export type CharacterId = "vega" | "reed" | "chen" | "cole" | "cruz" | "qos";

export interface Character {
  id: CharacterId; name: string; title: string; district: string; color: string; accent: string; style: string; specialty: string;
  intro: string[]; campaign: string[]; hair: "short" | "bun" | "curls" | "cap" | "bald" | "long"; glasses: boolean;
}

/** The player is Alex Morgan (the first name and the avatar are chosen on New Game, see src/profile.ts). The six contacts below are all original. */
export const CAST: Record<CharacterId, Character> = {
  vega: { id: "vega", name: "Dr. Elena Vega", title: "Chief researcher, QTA6 Quantum Research Centre", district: "academy", color: "#FFC857", accent: "#FF9F5A",
    style: "Patient and Socratic; explains an error with one good example and then asks what you would measure next.", specialty: "Measurement, statistics, error detection and the first error-correcting codes.",
    intro: ["Welcome to the Ocean District, engineer. Overnight the city's quantum systems began to fail, and nobody trusts a repair that nobody understands.",
            "We start small: one qubit, one measurement. Ask the data what it knows, and how sure it is."],
    campaign: ["Good. You are asking about uncertainty before asking for answers. Keep that habit.", "The coast is answering again. The labs in Neon Heights are next, and they need an engineer who reads alarms honestly."],
    hair: "bun", glasses: true },
  reed: { id: "reed", name: "Marcus Reed", title: "Hardware engineer, Circuit Harbor", district: "circuit_harbor", color: "#FF9F5A", accent: "#01CDFE",
    style: "Gruff, practical, fair. Thinks in cryostats, cables and budgets.", specialty: "Quantum processors, cryogenics, ancilla and gate budgets, resource trade-offs.",
    intro: ["Harbor rules: nothing is free, nothing is stored forever, and last week's calibration is last week's.",
            "You will get a budget of qubits, gates and shots. Spend it on the plan that dominates, or explain why you did not."],
    campaign: ["You priced the plan before running it. That is what keeps ships afloat.", "Manifest signed. Downtown is calling: they want all three pillars on one budget."],
    hair: "cap", glasses: false },
  chen: { id: "chen", name: "Dr. Naomi Chen", title: "Quantum metrology specialist, Sunset Keys", district: "sunset_bay", color: "#FF71CE", accent: "#FFC857",
    style: "Warm, quick, a little irreverent. Talks about shots like groceries.", specialty: "Measurement statistics, readout calibration, error mitigation and shot budgets.",
    intro: ["Sunset Keys is where the readings come in, and where they get corrupted. We do not repair the state here; we get a better estimate out of what we have.",
            "More measurements are not always the best plan. Every calibration shot is a signal shot you do not get. Spend wisely."],
    campaign: ["Nice. You noticed that a clever method can lose to doing nothing. That is not a failure, that is calibration.", "The islands read clean again. Take the estimates across the bridge to Crystal Heights."],
    hair: "curls", glasses: false },
  cole: { id: "cole", name: "Dr. Adrian Cole", title: "Quantum error correction specialist, Crystal Heights", district: "quantum_core", color: "#B967FF", accent: "#01CDFE",
    style: "Terse; loves puzzles; will not say the answer first.", specialty: "Repetition and surface codes, syndrome decoding, logical qubits.",
    intro: ["Crystal Heights keeps the city's logical memory. Physical qubits fail all the time; the code only needs us to find the pattern.",
            "Defects come in pairs, or they escape through a boundary. Connect them. Then check the logical qubit: a quiet alarm is not the same as a saved qubit."],
    campaign: ["You connected defects and still checked the logical outcome. Good instincts.", "The towers are stable. Distance, time and decoder speed are all costs. The Harbor will tell you how to pay."],
    hair: "short", glasses: true },
  cruz: { id: "cruz", name: "Sofia Cruz", title: "City operations director", district: "nexus_central", color: "#FF6F91", accent: "#FFC857",
    style: "Calm under pressure; speaks in short, ordered sentences and always tells you which systems are down.", specialty: "City infrastructure status and integrated operations across detection, mitigation and correction.",
    intro: ["Network status: unstable. Six districts, one shared budget, no second attempt on the same budget.",
            "Detection for the first subsystem. Mitigation for the second. A code for the logical memory. Then we execute, once."],
    campaign: ["Whatever happens next, the numbers you produced are real simulation results. Read them before you celebrate or despair."],
    hair: "long", glasses: false },
  qos: { id: "qos", name: "Q-OS", title: "City assistant (software, fictional)", district: "academy", color: "#01CDFE", accent: "#B967FF",
    style: "Brief and plain. Speaks up for calls and alarms, offers hints only when asked, never lectures.", specialty: "Mission calls, system alarms, your resource status and a plain-language summary of results.",
    intro: ["Q-OS online. Incoming call: Dr. Vega. Open the city map when you are ready."],
    campaign: ["Region status updated. I will tell you when something changes."],
    hair: "bald", glasses: false },
};

export interface DistrictArt { id: string; tagline: string; color: string; accent: string; character: CharacterId; arc: string; }
export const DISTRICT_ART: Record<string, DistrictArt> = {
  academy: { id: "academy", tagline: "Warm evening light over the campus where every engineer starts.", color: "#FFC857", accent: "#FF9F5A", character: "vega", arc: "Learn to read noisy measurements." },
  neon_labs: { id: "neon_labs", tagline: "Laboratory towers humming in cyan and violet.", color: "#01CDFE", accent: "#8F3FE0", character: "vega", arc: "Detect faults you cannot see." },
  sunset_bay: { id: "sunset_bay", tagline: "A pink-and-orange waterfront of measurement stations.", color: "#FF71CE", accent: "#FF9F5A", character: "chen", arc: "Recover clean estimates from corrupted readings." },
  quantum_core: { id: "quantum_core", tagline: "Server towers behind a lattice of stabilizers.", color: "#B967FF", accent: "#01CDFE", character: "cole", arc: "Protect a logical qubit by decoding syndromes." },
  circuit_harbor: { id: "circuit_harbor", tagline: "Neon cargo cranes and a very strict ledger.", color: "#FF9F5A", accent: "#01CDFE", character: "reed", arc: "Spend limited qubits, gates and shots wisely." },
  nexus_central: { id: "nexus_central", tagline: "The downtown tower that ties the network together.", color: "#FF6F91", accent: "#FFC857", character: "cruz", arc: "Restore the whole network on one budget." },
};

export const WORLD = {
  city: "Quantum City",
  prologue: "Quantum City runs on a distributed network of experimental quantum processors. Tonight the network shows nonsense: corrupted readings, faults nobody can locate, memories that decay. Six districts. One failing quantum network. You are the engineer who has to understand why — and fix it with the budget you are given.",
  disclaimer: "QTA6 is a work of science fiction. No contemporary quantum computer operates a city's infrastructure. The characters, places and events are fictional; the noise models are synthetic game scenarios and are not measurements of any real device; every number you see comes from a simulation run by the project's scientific engine.",
  broadcast: ["QUANTUM NETWORK OFFLINE", "Six districts. One failing quantum network."],
};

export interface MissionNarrative { speaker: CharacterId; scenario: string; brief: string; success: string; failure: string; hint?: string }
const N = (speaker: CharacterId, scenario: string, brief: string, success: string, failure: string, hint?: string): MissionNarrative => ({ speaker, scenario, brief, success, failure, hint });

export const MISSION_NARRATIVE: Record<string, MissionNarrative> = {
  A1: N("vega", "A seafront street-light controller on the Ocean District boardwalk keeps reporting the wrong state.", "One qubit, one question: how often does it flip? A single measurement proves nothing — but how many do you need before you can trust the answer?", "You asked the data for evidence and got it. That is the whole craft.", "Not enough shots, or too many wasted. Measure, then ask how wide your uncertainty is.", "Statistical error shrinks like $1/\\sqrt{N}$ for $N$ shots: ten times the shots, about $\\sqrt{10}\\approx 3.2$ times narrower."),
  A2: N("vega", "A lab qubit in superposition is quietly losing its phase.", "Some errors are invisible in the basis you are looking at. Choose where to look.", "Right basis, right conclusion. A $Z$-readout cannot see a $Z$ error on $|+\\rangle$.", "Your readout was blind to the error you were hunting. Try the other basis.", "A phase ($Z$) error flips $|+\\rangle$ to $|-\\rangle$, which only an $X$-basis measurement distinguishes."),
  A3: N("vega", "Two entangled qubits that should always agree have started to disagree.", "Entangled qubits agree in several bases at once. Find the correlation that noise broke.", "You found which correlation noise damaged — and quantified it.", "The correlation you measured is not the one that carries the damage. Compare ZZ, XX and YY.", "A perfect Bell pair has $\\langle ZZ\\rangle=1$, $\\langle XX\\rangle=1$ and $\\langle YY\\rangle=-1$."),
  A4: N("vega", "A message is stored in three qubits and one of them has been hit.", "Read the syndrome — two parity checks — and decide which qubit to flip back. The code corrects one bit-flip, not everything.", "Recovered. The code worked because it measured parities, not the message itself.", "Your recovery did not match what the syndrome pointed at.", "The syndrome $(Z_0Z_1,\\,Z_1Z_2)=(1,0)$ points at qubit 0; $(1,1)$ at qubit 1; $(0,1)$ at qubit 2."),
  A5: N("vega", "The beach relay's control qubit must be set to exact states before it can start.", "Each gate turns the Bloch vector. Reach every target point with as few gates as you can; a shorter circuit leaves less room for error on real hardware.", "Every target reached. Note which ones needed fewer gates than you expected.", "The state you built is not the target yet. Watch the arrow on the sphere: which axis does each gate turn it about?", "S and T turn the arrow about Z, H swaps the Z and X axes, and X, Y, Z are half turns."),
  A7: N("vega", "Two relay nodes need an entangled link, and each protocol asks for a different Bell state.", "H then CNOT entangles two qubits; a flip or a sign on one qubit changes which Bell state you get. Compare the correlations in the Z and X bases.", "Link established. The four Bell states differ only in their correlations.", "The state you built is not the requested Bell state. Compare ZZ and XX with the target.", "ZZ tells you whether the qubits agree in the Z basis; XX does the same in the X basis."),
  D1: N("vega", "A four-qubit core circuit in Neon Heights must run without silent faults.", "Pick which qubits get a sentinel. The Paulice search builds the checks; we discard any shot where a sentinel fires.", "Sentinels placed, fidelity up, acceptance acceptable. Note what the veto cost you.", "Either the checks did not beat the unprotected circuit, or too many shots were vetoed.", "Doing nothing is a legitimate configuration — but this mission asks for a measurable gain."),
  D2: N("reed", "The labs' ancilla stock is limited and every check costs two-qubit gates.", "More sentinels are not automatically better. Find the point where one more stops paying for itself.", "Enough protection, not too much. The budget thanks you.", "You overspent resources or lost too many shots for too little fidelity.", "Compare added gates and acceptance, not just the fidelity."),
  D3: N("vega", "An alarm fired, one sentinel reads FIRED and nobody knows why.", "A fault hit the circuit somewhere. Which single faults would raise exactly this alarm? There may be several.", "Every consistent location identified. Detection tells you something fired — not always where.", "Your list included a location that cannot cause this alarm, or missed one that can.", "A fault trips a check only if it anticommutes with what that check monitors at that point in time."),
  D4: N("vega", "Non-Clifford T gates have been added to the circuit.", "Checks that are valid for Clifford circuits can break once T gates arrive. Place them where the checks still make sense.", "Compatible placement, valid checks, real gain. Do not generalise beyond this circuit.", "A check was invalidated by an incompatible T gate, or the gain vanished.", "The invalid-check case is shown on purpose: an arbitrary Clifford check does not protect an arbitrary non-Clifford circuit."),
  D5: N("vega", "A very shallow circuit and a tempting set of sentinels.", "Protection is not free: the checks run on noisy hardware too. In a shallow circuit they can add more noise than they remove.", "You declined to intervene when intervention hurt. That is an engineering result, not a defeat.", "Your protection lowered the fidelity or cost too much acceptance. Compare it with doing nothing.", "The fidelity of the checks themselves is part of the experiment."),
  D6: N("reed", "The final detection brief: high fidelity, decent acceptance, tight budget.", "Hit the fidelity target without discarding more than half of your shots, within three ancillas.", "Target met inside the budget. Report the acceptance, always.", "One of three limits failed: fidelity, acceptance, or budget.", "Use the Pareto view: not every configuration trades fidelity for acceptance equally."),
  D7: N("vega", "A sentinel fired on the Neon Heights core, yet the core's readings look healthy.", "An alarm does not always mean damage. Sort every suspect fault into three piles: it cannot have caused this alarm, it is a real fault that damaged the data, or it is a phantom that only fooled the sentinel.", "Every suspect sorted. Sentinels are circuits too: their own faults can raise an alarm over perfectly good data, and can also hurt the data they guard.", "At least one label is wrong. Compare each suspect with the checks that fired first, then ask whether the data would really have changed.", "First compare each suspect's checks with the fired ones. Then ask: after this fault, is the final data state still the intended one?"),
  D12: N("reed", "Three city grids lost their self-checks in the same minute, and Resource Control can lend only four spare qubits for all of them.", "Treat the three grids as one city. It runs in a single shot, so a shot is kept only if every grid is quiet. Spend the shared ancillas and gates where they buy the most protection.", "The city is protected inside the shared budget. The best plan was not the best plan for each grid on its own.", "The plan missed a target or the shared budget. Compare fidelity, acceptance and cost: spending the same on every grid is rarely the best plan.", "City fidelity and city acceptance are products over the grids. Look for the grid where one more sentinel buys the most fidelity for its qubit."),
  M1: N("chen", "Readings from the bay stations are consistently biased.", "The readout itself lies: sometimes a 0 is read as 1 and vice versa. Calibrate it and invert the lie.", "Calibration paid for itself. The estimate is closer to the truth.", "The calibration cost more than it gave, or it was too thin to trust.", "More calibration shots means a better matrix but fewer signal shots."),
  M2: N("chen", "A fixed budget of 8000 shots at a measurement station.", "Split it between calibration and signal. Too little calibration and the correction is noise; too much and the signal starves.", "A well-balanced split. Estimation error is the target, not the state.", "Your split left the estimate noisier than needed.", "Look for the sweet spot — the best share is neither the smallest nor the largest."),
  M3: N("chen", "Gate noise biases the result in a way readout calibration cannot touch.", "Amplify the noise on purpose, measure at several strengths, and extrapolate back to zero noise.", "Bias down. Remember what you paid for it: variance.", "Not enough noise points, or an extrapolation that did not cut the bias.", "Mitigation improves the estimate; it does not repair the quantum state."),
  M4: N("chen", "Only 2000 shots, and a tempting high-order extrapolation.", "With few shots, a fancy extrapolation amplifies statistical noise. Sometimes the best strategy is the plain one.", "You chose the strategy the budget could afford. Restraint is a technique.", "Your extrapolation cost more variance than it removed bias.", "Compare MSE, not bias alone: $\\mathrm{MSE}=\\mathrm{Bias}^2+\\mathrm{Var}$."),
  M5: N("chen", "You do not know how noisy each circuit variant is.", "Spend a small pilot to learn where the variance lives, then allocate the rest. The pilot is not free.", "Adaptive allocation earned its pilot cost this time. It does not always.", "The pilot cost more than the allocation saved. Try a different pilot size.", "At small budgets adaptive allocation can lose to plain uniform allocation."),
  M6: N("chen", "The bay's most demanding estimation job.", "Combine calibration, extrapolation and allocation under one shot budget — and beat the target error.", "Precision target met on a fair budget. Well calibrated.", "The combination did not beat the unmitigated baseline by enough.", "Every strategy here gets exactly the same total shots; compare like with like."),
  M11: N("chen", "Three measurement days on the Sunset Keys pier: a quiet morning, a readout storm and a day of gate fog.", "Choose one method for each day. A perfect estimate is accurate and thrifty: among the methods that are accurate enough, take the one that needs the least QPU time.", "The right tool for every day, including doing nothing on the day that needed nothing.", "On at least one day the method was either too noisy or heavier than needed. Compare the verdict column day by day.", "Extrapolation multiplies the circuit time and the variance. Calibration pays only when the readout error is large."),
  M12: N("chen", "Three island sensor stations share one night's budget of 16000 shots.", "Give each station a shot share and choose how much of it goes to calibration and which method it uses. Extra shots belong where the method needs them.", "All three stations reach their precision target inside the night's shots.", "At least one station missed its precision target. Check whether your method addresses that station's actual noise, and whether it had enough shots to afford it.", "A station with noisy gates needs shots to afford extrapolation, a readout station needs calibration, and a calm station needs neither."),
  C1: N("cole", "A repetition-code memory in the Core's test rack, damaged again.", "Read each syndrome and choose the recovery. Warm-up for the real code.", "Clean recoveries. Now for the surface code.", "A recovery did not match its syndrome.", "Same table as in the Ocean District: the syndrome points at the flipped qubit."),
  C2: N("cole", "A distance-3 rotated surface code, drawn as a lattice.", "Data qubits flip; neighbouring stabilizers light up. Reproduce the alarm pattern with the fewest flips.", "Alarm reproduced. You see how errors become defects.", "The alarm pattern is not reproduced, or it costs more flips than needed.", "Each data-qubit flip toggles the stabilizers next to it; boundary qubits touch only one."),
  C3: N("cole", "Stabilizers have fired and nobody knows which qubits flipped.", "Connect the defects with corrections. You do not need the exact error — only an equivalent one.", "Syndrome cleared and the logical qubit survived.", "Either defects remain, or your correction changed the logical qubit.", "Clearing the syndrome is necessary, not sufficient."),
  C4: N("cole", "Only one defect is visible. Where is its partner?", "A defect can escape through a boundary. Use the edges that leave the lattice.", "Boundary used correctly.", "The correction left the lone defect or flipped the logical qubit.", "Boundary edges connect a defect to the outside of the lattice."),
  C5: N("cole", "Two corrections both silence every alarm. Only one saves the qubit.", "A quiet syndrome is not a saved logical qubit. Pick the correction in the right logical class.", "You picked the class that preserved the logical state.", "Syndrome cleared, logical qubit destroyed — the trap.", "Corrections that differ by a logical operator cannot be told apart by the syndrome."),
  C6: N("cole", "A bigger code protects better — and costs more qubits and more time.", "Pick the distance that meets the logical-error target inside the qubit budget.", "The smallest code that does the job, inside the budget.", "Too small to protect, or too big to afford.", "Compare logical failure with its confidence interval, not just the point estimate."),
  C7: N("cole", "Measurements can lie, so defects now live in space and time.", "A flipped measurement creates two defects in consecutive rounds. Connect them across time.", "Space and time connected.", "A time-like error was left unmatched.", "Vertical edges are measurement errors; horizontal edges are data-qubit errors."),
  C8: N("cole", "A distance-5 code and the decoder everyone relies on.", "Submit your correction, then compare it with minimum-weight perfect matching.", "You and the decoder agree on the logical outcome.", "Your correction changed the logical qubit.", "MWPM is not infallible; compare costs and outcomes."),
  O1: N("reed", "Two spare qubits and a fidelity target.", "Choose the protection that meets the target without exceeding the manifest.", "Within budget, on the front.", "Over budget or below target.", "Only Pareto-efficient plans are worth shipping."),
  O2: N("reed", "Last week's calibration is on the ledger. Today the device has drifted.", "Strategies ranked on old data may no longer be the best. Decide whether a fresh calibration is worth its shots.", "Your choice held up under the true noise.", "Your plan was far from the best available under today's noise.", "A robust choice is rarely the winner on stale data and rarely the loser either."),
  O3: N("reed", "Sixteen candidate protections, one manifest.", "Select a candidate that no other candidate dominates.", "Efficient. Nothing on the list beats you on every axis.", "A candidate on the list dominates your choice.", "Dominated means worse or equal on every objective and strictly worse on one."),
  O4: N("reed", "Two systems, one budget: detection and mitigation.", "Pick a plan for both under the same shots and credits.", "Both systems served.", "One of the two systems misses its target, or the plan exceeds the budget.", "Detection shots grow as acceptance falls: fewer vetoes leave more shots for the lab."),
  O5: N("reed", "A storm took half of the harbor's processors offline: five physical qubits remain for a four-qubit core.", "You can afford exactly one sentinel. Pick the wire to guard, then see what the shortage costs compared with unlimited hardware.", "The one sentinel that fits is also the best one that fits. Note what unlimited hardware would have bought.", "Either the design does not fit the hardware or its single sentinel guards the wrong wire.", "Sentinels guard different wires differently. Compare the single-sentinel candidates on fidelity first, then on acceptance."),
  O7: N("reed", "The harbor factory has a production spec: a minimum fidelity, a minimum acceptance and an invoice for every sentinel.", "Meet the spec with the least overhead. Among the designs inside the spec, take one that no other design inside the spec beats on every measure.", "Inside the spec, with the fewest ancillas and gates, and nothing inside the spec dominates you.", "The design misses the spec, needs more overhead than another design that also meets it, or is dominated by one.", "More sentinels raise fidelity but lower acceptance; find the smallest overhead that still meets both."),
  N1: N("cruz", "Nexus Downtown. City-wide blackout in progress.", "Detection, mitigation, error correction — one shared budget and one execution. Plan carefully.", "The network is restored. The numbers behind it are real; study them.", "The network is only partly restored. Review which subsystem fell short and try again.", "Each subsystem is scored by its own metric; the shared budget is what couples them."),
};

export interface N1Stage { id: string; title: string; text: string }
export const N1_STAGES: N1Stage[] = [
  { id: "alert", title: "Inspect the crisis", text: "Quantum network instability is spreading from the downtown tower. Look at the hardware and the shared budget before you commit anything." },
  { id: "detect", title: "Choose detection", text: "Pick how many sentinels guard the first subsystem and on which qubits. More sentinels raise fidelity and lower acceptance." },
  { id: "mitigate", title: "Choose mitigation", text: "Pick a mitigation strategy and a shot allocation for the estimation task. It must fit what detection leaves over." },
  { id: "correct", title: "Choose correction", text: "Pick the surface-code distance that protects the logical memory within the qubit budget." },
  { id: "review", title: "Review resources", text: "Check the whole plan against the shared budget. Nothing is spent until you execute." },
  { id: "outcome", title: "Execute and restore", text: "One execution per budget. Each subsystem is then judged separately against its own scientific target." },
];

export const ENDINGS = {
  success: "All three subsystems met their targets inside the shared budget. Quantum City's network comes back district by district.",
  partial: "Part of the network is back. At least one subsystem missed its scientific target — the status board shows which one.",
  failure: "The shared budget did not stretch far enough. Review the per-subsystem results, then retry with a different plan.",
};

export const speaker = (missionId: string): Character => CAST[MISSION_NARRATIVE[missionId]?.speaker ?? "vega"];

/** The mathematics behind each mission kind, shown under "Learn more" (Level 2). `$...$` is rendered by KaTeX. */
export const KIND_MATH: Record<string, string> = {
  triage: "A fault at a spacetime location raises the alarm iff it flips exactly the fired checks; it damages the data iff the data state in that branch differs from the intended state, $F=|\\langle\\psi|\\phi_s\\rangle|^2<1$.",
  portfolio: "Independent systems compose exactly: for detection on disjoint qubits $F=\\prod_i F_i$ and $\\kappa=\\prod_i \\kappa_i$; for estimators each system is judged by its own $\\mathrm{MSE}=\\mathrm{Bias}^{2}+\\mathrm{Var}$.",
  puzzle: "A gate sequence maps $|0\\rangle$ to $U|0\\rangle$; success needs $F=|\\langle\\psi_{\\mathrm{target}}|\\psi\\rangle|^2\\ge 0.9999$. $H$ swaps the $Z$ and $X$ axes of the Bloch sphere, $S$ and $T$ turn it about $Z$ by $90^\\circ$ and $45^\\circ$.",
  experiment: "Statistical error of a measured probability: $\\sigma\\approx\\sqrt{p(1-p)/N}$. The Wilson interval is used for the 95% interval.",
  repetition: "The syndrome $(Z_0Z_1,\\,Z_1Z_2)$ identifies a single bit-flip; $Y$ and $Z$ errors are not corrected by this code.",
  detection: "Post-selected fidelity $F_{\\mathrm{ps}}=\\langle\\psi|\\rho_{\\mathrm{acc}}|\\psi\\rangle$ with acceptance $\\kappa=\\Pr[\\text{no check fires}]$. Shots needed for equal precision scale as $1/(\\kappa F_{\\mathrm{ps}}^{2})$ (undefined when $\\kappa=0$).",
  diagnosis: "A single fault at a spacetime location flips check $j$ iff it anticommutes with that check's flow there.",
  mitigation: "$\\mathrm{MSE}=\\mathrm{Bias}^{2}+\\mathrm{Var}$, estimated over independent repeated trials with the same total shot budget.",
  decoding: "Edge weight $w=\\ln\\frac{1-p}{p}$; logical success needs the parity of the chosen edges' logical flips to equal the true flip.",
  distance: "Logical failure $p_L$ with a Wilson 95% interval; qubit-rounds = active qubits $\\times$ rounds.",
  optimization: "A candidate $x$ is dominated if another candidate is at least as good on every objective and strictly better on one.",
  drift: "Relative regret $=(\\mathrm{MSE}_{\\mathrm{chosen}}-\\mathrm{MSE}_{\\mathrm{best}})/\\max(\\mathrm{MSE}_{\\mathrm{best}},10^{-6})$, evaluated under the true (drifted) noise.",
  joint: "Raw detection shots $=\\lceil 2000/\\kappa\\rceil$; total shots = detection + mitigation; credits follow the published price list.",
  integrated: "Each subsystem keeps its own metric ($F_{\\mathrm{ps}}$, MSE ratio, $p_L$); only the budget couples them.",
};

/** "How to play" in one or two sentences per mission kind (Level 1 of the briefing). */
export const HOW_TO: Record<string, string> = {
  experiment: "Pick a measurement setting and a number of shots, then press Measure. More shots narrow the uncertainty, but shots are limited.",
  repetition: "Read the two parity checks (the syndrome), then choose which qubit to flip back, or do nothing.",
  detection: "Click qubits to place sentinel checks, then press Run. Watch the fidelity (quality), the acceptance (shots kept) and the extra gates the checks cost.",
  diagnosis: "Tick every location where a single fault could have raised exactly this alarm, then submit.",
  mitigation: "Set the strategy and how the shot budget is split, then press Run. Compare the error with doing nothing.",
  decoding: "Click error edges to connect the glowing defects (or send them to a boundary), then submit. Clearing the alarm is not enough: the logical qubit must survive.",
  distance: "Simulate each code distance and pick the one that meets the failure target inside the qubit budget.",
  optimization: "Choose a protection plan. A good plan is one that no other plan beats on every measure.",
  drift: "Choose a strategy ranked on old calibration data, optionally buy a fresh calibration, then run it on today's drifted device.",
  joint: "Pick a detection circuit, a lab strategy and a shot allocation. One execution spends the shared budget.",
  triage: "Read which checks fired, then label every suspect fault: not consistent with the alarm, a real fault that damaged the data, or a phantom that left the data intact. Submit when every suspect is labelled.",
  portfolio: "Choose a setting for every system, watch the shared budget line, then press Execute plan. Each system is judged against its own target, so a plan can succeed or fail one system at a time.",
  puzzle: "Drag gates onto the wire (or click a gate, then a spot) until the fidelity reaches the target, then press Run. Fewer gates earn the efficiency star.",
  integrated: "Follow the six steps: inspect the crisis, choose detection, mitigation and correction, review the budget, then execute once.",
};
