// Code-split screens. A small wrapper is used instead of React.lazy: with React.lazy the first render of a screen always suspends and React then
// holds the fallback for at least 300 ms before revealing content that is already there. This wrapper renders the screen synchronously when its
// chunk has been preloaded (the map, briefing and title screen preload it), and shows a short "Loading…" only when it has not.
import { useEffect, useState, type ComponentType } from "react";

/** After this long without the chunk, the placeholder says so and offers a reload (a stalled or dropped connection; progress is saved in the browser). */
export const SLOW_MS = 12000;

export function lazyScreen<P extends object>(load: () => Promise<ComponentType<P>>) {
  let Loaded: ComponentType<P> | null = null;
  let pending: Promise<void> | null = null;
  const preload = (): Promise<void> => (pending ??= load().then((c) => { Loaded = c; }, (e) => { pending = null; throw e; }));
  function Screen(props: P) {
    const [, tick] = useState(0);
    const [slow, setSlow] = useState(false);
    useEffect(() => {
      // The chunk can finish between the render of this placeholder and this effect (nothing re-renders it then): show the screen in that case too.
      if (Loaded) { tick((n) => n + 1); return; }
      let live = true;
      preload().then(() => { if (live) tick((n) => n + 1); }).catch(() => { if (live) setSlow(true); });
      const t = setTimeout(() => { if (live) setSlow(true); }, SLOW_MS); // a stalled connection must not leave an endless "Loading…"
      return () => { live = false; clearTimeout(t); };
    }, []);
    if (Loaded) return <Loaded {...props} />;
    return slow
      ? <p role="status" className="muted">This part of the game is taking long to load (or the connection dropped). <button className="link" onClick={() => window.location.reload()}>Reload the page</button> to try again; your progress is saved.</p>
      : <p role="status" className="muted">Loading…</p>;
  }
  return Object.assign(Screen, { preload });
}

export const MissionScreen = lazyScreen(() => import("./MissionScreen").then((m) => m.MissionScreen));
export const Codex = lazyScreen<{ onClose: () => void }>(() => import("./Codex").then((m) => m.Codex));
export const Sandbox = lazyScreen<{ onClose: () => void }>(() => import("./Sandbox").then((m) => m.Sandbox));
export const SettingsScreen = lazyScreen<{ onClose: () => void }>(() => import("./Settings").then((m) => m.SettingsScreen));
export const Credits = lazyScreen<{ onClose: () => void }>(() => import("./Credits").then((m) => m.Credits));
export const CircuitLab = lazyScreen<{ onClose: () => void }>(() => import("./CircuitLab").then((m) => m.CircuitLab));
export const Crisis = lazyScreen<{ onClose: () => void }>(() => import("./Crisis").then((m) => m.Crisis));

export const loadMissionScreen = () => MissionScreen.preload();

/** Fetch the mission-screen chunk first and then the overlay chunks (about 100 kB together, 30 kB gzipped). Resolves when all of them have loaded. */
export const preloadScreens = (): Promise<void> => loadMissionScreen().then(() => Promise.all([Codex.preload(), SettingsScreen.preload(), Sandbox.preload(), Credits.preload(), CircuitLab.preload()])).then(() => undefined);

/** Warm the same chunks once the title screen is up and the browser is idle. */
export function warmOverlays(): void {
  const run = () => { void preloadScreens().catch(() => undefined); };
  const w = window as unknown as { requestIdleCallback?: (f: () => void) => void };
  if (w.requestIdleCallback) w.requestIdleCallback(run); else setTimeout(run, 800);
}
