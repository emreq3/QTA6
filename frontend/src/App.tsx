import { Icon } from "./art";
import { ConfirmDialog } from "./components/common";
import type { Json } from "./engine";
import { Briefing } from "./screens/Briefing";
import { CampaignComplete } from "./screens/Complete";
import { Opening } from "./screens/Opening";
import { MainMenu } from "./screens/MainMenu";
import { MapScreen } from "./screens/MapScreen";
import { ResultScreen } from "./screens/ResultScreen";
import { Challenge } from "./screens/Challenge";
import { QPhone } from "./screens/QPhone";
import { Share } from "./screens/Share";
import { SettingsProvider, useSettings } from "./settings";
import { GameProvider, useGame } from "./store";
import { UiProvider, useUi } from "./ui";
import { CircuitLab, Codex, Credits, Crisis, MissionScreen, Sandbox, SettingsScreen } from "./screens/lazy";
import { useCallback, useEffect, useRef, useState } from "react";
import { hashFor, parseHash, type OverlayRoute, type Route } from "./routing";
import { ErrorBoundary } from "./components/ErrorBoundary";

// Parts that are not needed to show the title screen load on demand (src/screens/lazy.tsx): the mission workspaces when the first mission begins,
// and the Codex, Sandbox, Settings and Credits when opened. KaTeX has its own lazy chunk (src/math).

function Screen() {
  const { state, data, error } = useGame();
  if (error) return <div className="notice" role="alert">Could not load the campaign data: {error}. Run <code>python -m qta6.cli export --profile standard</code> (or reload the page).</div>;
  // the title screen needs no mission data, so it appears immediately while the (large) campaign file is still downloading
  if (!data && state !== "main_menu") return <p role="status">Loading campaign data…</p>;
  switch (state) {
    case "main_menu": return <MainMenu />;
    case "district_selection": return <MapScreen />;
    case "mission_briefing": return <Briefing />;
    case "strategy_configuration": case "resource_allocation": case "experiment_execution": case "scientific_analysis": case "replay": return <MissionScreen />;
    case "mission_success": return <ResultScreen success />;
    case "mission_failure": return <ResultScreen success={false} />;
    case "campaign_complete": return <CampaignComplete />;
  }
}

const SCREEN_TITLE: Record<string, string> = { main_menu: "Main menu", district_selection: "City map", mission_briefing: "Mission briefing", strategy_configuration: "Mission workspace", resource_allocation: "Mission workspace", experiment_execution: "Mission workspace", scientific_analysis: "Mission workspace", replay: "Mission workspace", mission_success: "Mission complete", mission_failure: "Mission result", campaign_complete: "Campaign complete" };
const OVERLAY_TITLE: Record<string, string> = { codex: "Quantum Codex", sandbox: "Scientific sandbox", settings: "Settings", credits: "Credits", lab: "Circuit Lab", share: "Share Game", challenge: "Challenge Mode", crisis: "Crisis mode" };

/** Opens the screen named by the address (#/demo, #/city, #/lab, #/codex, #/mission/A1 ...) and keeps the address in step with the game. */
function useHashRoutes(introActive: boolean) {
  const { state, go, selectMission, startDemo, leaveMission, mission, mode, data } = useGame();
  const { overlay, overlayTab, open, close } = useUi();
  const pending = useRef<Route | null>(typeof window === "undefined" ? null : parseHash(window.location.hash));
  const apply = useCallback((r: Route) => {
    if (r.kind === "overlay") { open(r.overlay, r.tab); return; }
    close();
    if (r.kind === "menu") { if (state !== "main_menu") { leaveMission(); go("main_menu"); } return; }
    if (state === "main_menu") {
      if (r.kind === "demo") { startDemo(); return; }
      go("district_selection");
      if (r.kind === "mission") selectMission(r.id); // refuses a locked mission and says why: a link never skips the unlock chain
    }
  }, [state, go, selectMission, startDemo, leaveMission, open, close]);
  const appliedAt = useRef(-1e9);
  // a mission link waits until the campaign data is here (it needs it to check the unlock rules); every other route can open at once
  useEffect(() => { const r = pending.current; if (!introActive && r && (r.kind !== "mission" || data)) { pending.current = null; appliedAt.current = performance.now(); apply(r); } }, [introActive, apply, data]);
  useEffect(() => {
    const onHash = () => { const r = parseHash(window.location.hash); if (!r) return; if (introActive) pending.current = r; else apply(r); };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [apply, introActive]);
  // The address follows the game (replaceState: no extra history entries, no hashchange event). In the very commit that applies a link the screen is still the
  // menu (the state change lands one render later), so that one pass must not write: it would erase the link from the address bar for a moment.
  useEffect(() => {
    if (introActive || pending.current || performance.now() - appliedAt.current < 50) return;
    const r: Route = overlay ? { kind: "overlay", overlay: overlay as OverlayRoute, tab: overlayTab ?? undefined }
      : mode === "demo" ? { kind: "demo" } : mission && state !== "district_selection" && state !== "main_menu" ? { kind: "mission", id: mission.id }
      : state === "district_selection" ? { kind: "city" } : { kind: "menu" };
    const h = hashFor(r);
    if (window.location.hash !== h && !(h === "#/" && window.location.hash === "")) window.history.replaceState(null, "", h === "#/" ? window.location.pathname + window.location.search : h);
  }, [introActive, overlay, overlayTab, state, mission, mode]);
}

function Shell() {
  const { state, go, history, leaveMission } = useGame();
  const { overlay, open, close, introActive, finishIntro, previewTrack, phone, setPhone } = useUi();
  const { settings, update, sfx, unlockAudio, setMusic } = useSettings();
  const { mission } = useGame();
  useHashRoutes(introActive);
  const [leave, setLeave] = useState(false);
  const inMission = ["strategy_configuration", "scientific_analysis", "resource_allocation", "experiment_execution", "replay"].includes(state);
  const toMenu = () => { leaveMission(); go("main_menu"); };
  const brand = () => (inMission && history.length > 0 ? setLeave(true) : toMenu());
  // background music follows the screen (nothing plays while sound is off). One track at a time, cross-faded. During the opening the Opening itself
  // owns the music (it joins the soundtrack at the bar line of the poster on screen); when it ends the menu simply keeps playing the same track.
  useEffect(() => {
    if (introActive) return;
    const track = state === "main_menu" || state === "campaign_complete" ? "menu"
      : mission?.kind === "integrated" ? "tension" : mission && ["neon_labs", "sunset_bay"].includes(mission.district) ? "lab" : "campaign";
    setMusic(previewTrack ?? track);
  }, [introActive, state, mission, previewTrack, setMusic]);
  // A new screen starts at the top. Without this, a screen opened from a button low on a long page (the menu on a phone) kept the old scroll position, with its first
  // heading and tabs hidden under the sticky top bar (found by the accessibility audit: tabs covered by the bar fail the target-size rule). Playing a mission is not a new screen.
  const scrollKey = overlay ? `o:${overlay}` : ["main_menu", "district_selection", "mission_briefing", "mission_success", "mission_failure", "campaign_complete"].includes(state) ? `s:${state}` : null;
  useEffect(() => {
    if (scrollKey === null) return;
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [scrollKey]);
  const mute = async () => { const muted = !settings.muted; update({ muted }); if (!muted) { await unlockAudio(); window.setTimeout(() => sfx("confirm"), 40); } };
  return (
    <div className="app" data-opening={introActive ? "" : undefined}>
      <a className="skip-link" href="#main" tabIndex={introActive ? -1 : 0}>Skip to content</a>
      {introActive && <ErrorBoundary fallback={null} onError={finishIntro}><Opening onDone={finishIntro} /></ErrorBoundary>}
      <header className="topbar" inert={introActive}>
        <button className="brand" onClick={brand} aria-label="QTA6 — main menu">QTA6</button>
        <span className="tagline">quantum error detection · mitigation · correction</span>
        <span className="spacer" />
        <button className="small ghost" onClick={() => (state === "district_selection" ? go("main_menu") : go("district_selection"))} hidden={inMission}><Icon name="map" /> {state === "district_selection" ? "Menu" : "Map"}</button>
        <button className="small ghost" onClick={() => setPhone(!phone)} aria-label="Open Q-PHONE" aria-expanded={phone}><Icon name="users" /></button>
        <button className="small ghost" onClick={() => open("codex")} aria-label="Open the Quantum Codex"><Icon name="book" /></button>
        <button className="small ghost" onClick={() => open("settings")} aria-label="Open settings"><Icon name="settings" /></button>
        <button className="small ghost" role="switch" aria-checked={!settings.muted} onClick={() => void mute()} aria-label="Sound effects and music"><Icon name={settings.muted ? "mute" : "volume"} /></button>
      </header>
      <main id="main" className={state === "main_menu" && !overlay ? "" : "page"} tabIndex={-1} inert={introActive}>
        <h1 className="sr-only">QTA6 — Quantum City: {overlay ? OVERLAY_TITLE[overlay] : SCREEN_TITLE[state]}</h1>
        {/* the underlying screen stays mounted while an overlay is open, so no in-progress mission state is lost */}
        <div hidden={!!overlay}><Screen /></div>
        {overlay === "codex" && <Codex onClose={close} />}
        {overlay === "sandbox" && <Sandbox onClose={close} />}
        {overlay === "settings" && <SettingsScreen onClose={close} />}
        {overlay === "credits" && <Credits onClose={close} />}
        {overlay === "lab" && <CircuitLab onClose={close} />}
        {overlay === "share" && <Share onClose={close} />}
        {overlay === "challenge" && <Challenge onClose={close} />}
        {overlay === "crisis" && <Crisis onClose={close} />}
      </main>
      {phone && !introActive && <QPhone onClose={() => setPhone(false)} />}
      <footer className="center muted small site-foot" inert={introActive}>
        Science fiction with real simulations: noise models are synthetic and campaign results are replayed from precomputed runs (live only in the Sandbox). <button className="link" onClick={() => open("credits")}>About and credits</button>
      </footer>
      {leave && <ConfirmDialog danger title="Leave this mission?" confirm="Leave and go to menu" onCancel={() => setLeave(false)} onConfirm={() => { setLeave(false); toMenu(); }} body={<p>Your runs in this attempt will be lost.</p>} />}
    </div>
  );
}

export default function App({ initialData, skipIntro }: { initialData?: Json; skipIntro?: boolean }) {
  return (
    <SettingsProvider>
      <UiProvider skipIntro={skipIntro}>
        <ErrorBoundary><GameProvider initialData={initialData}><Shell /></GameProvider></ErrorBoundary>
      </UiProvider>
    </SettingsProvider>
  );
}
