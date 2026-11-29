import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Icon, Logo } from "../art";
import {
  PHYSICISTS,
  PhysicistBackdrop,
  PhysicistPortrait,
  PosterMath,
  type Physicist,
} from "../art/physicists";
import { StudioLogo } from "../art/StudioLogo";
import { whenMathReady } from "../math";
import { useSettings } from "../settings";
import { useGame } from "../store";
import { preloadScreens } from "./lazy";

/** Studio ident followed by the four original scientist posters and one persistent progress track.
 * Real loading runs in parallel; Skip Intro is available from the first render. */
export const OPENING_BPM = 90;
export const BAR_SECONDS = (60 / OPENING_BPM) * 4;
export const STUDIO_SECONDS = 2.5;
export const STUDIO_REDUCED_S = 2.5;
export const REDUCED_CARD_S = 1.3;
export const OPENING_SCENES = PHYSICISTS.map((p, i) => ({
  id: p.id,
  from: STUDIO_SECONDS + i * BAR_SECONDS,
  to: STUDIO_SECONDS + (i + 1) * BAR_SECONDS,
}));
export const OPENING_DURATION =
  STUDIO_SECONDS + PHYSICISTS.length * BAR_SECONDS;
const FINAL_WAIT_S = 12; // bounded wait for pending resources; Skip Intro is always available
const END_HOLD_S = 0.3; // the full bar stays visible for this long before the menu opens
const NON_SKIP_KEYS = new Set([
  "Tab",
  "Shift",
  "Control",
  "Alt",
  "Meta",
  "CapsLock",
]); // Tab must stay free to reach the buttons

/** Real loading progress: the four things the game needs before the menu is fully ready, each reported when it has actually finished.
 *  Nothing here is a timer or an estimate; the count moves only when one of them completes. */
export function useLoadProgress(): {
  done: number;
  total: number;
  ready: boolean;
} {
  const { data } = useGame();
  const [fonts, setFonts] = useState(
    () =>
      typeof document === "undefined" ||
      !(document as unknown as { fonts?: unknown }).fonts,
  );
  const [screens, setScreens] = useState(false);
  const [math, setMath] = useState(false);
  useEffect(() => {
    let live = true;
    const f = (document as unknown as { fonts?: { ready: Promise<unknown> } })
      .fonts;
    if (f)
      void f.ready.then(
        () => live && setFonts(true),
        () => live && setFonts(true),
      );
    const w = window as unknown as {
      requestIdleCallback?: (fn: () => void) => number;
    };
    const start = () => {
      void preloadScreens().then(
        () => live && setScreens(true),
        () => live && setScreens(true),
      ); // a failed chunk must not block the menu: it loads on demand
      void whenMathReady().then(() => live && setMath(true));
    };
    if (w.requestIdleCallback) w.requestIdleCallback(start);
    else window.setTimeout(start, 60); // after the first frame has painted
    return () => {
      live = false;
    };
  }, []);
  const done = [data !== null, fonts, screens, math].filter(Boolean).length;
  return { done, total: 4, ready: done === 4 };
}

const Poster = memo(function Poster({
  p,
  index,
  state,
  reduced,
}: {
  p: Physicist;
  index: number;
  state: "idle" | "active" | "leaving" | "done";
  reduced: boolean;
}) {
  return (
    <section
      className="poster"
      data-state={state}
      data-id={p.id}
      data-index={index}
      data-reduced={reduced ? "" : undefined}
      style={{ ["--accent" as string]: p.accent }}
      aria-label={`${p.name}: ${p.subtitle}`}
    >
      <div className="poster-bg">
        <div className="poster-stage">
          <PhysicistBackdrop id={p.id} />
          <PosterMath id={p.id} />
        </div>
      </div>
      <div className="poster-shade" />
      <div className="poster-fig">
        <PhysicistPortrait id={p.id} />
      </div>
      <div className="poster-title">
        <p className="pt-name" data-long={p.name.length > 14 ? "" : undefined}>
          {p.name}
        </p>
        <p className="pt-sub">{p.subtitle}</p>
        <p className="pt-years">{p.years}</p>
      </div>
    </section>
  );
});

export function Opening({ onDone }: { onDone: () => void }) {
  const { reducedMotion, settings, update, unlockAudio, audio } = useSettings();
  const progress = useLoadProgress();
  const [t, setT] = useState(0);
  const [holding, setHolding] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const done = useRef(false);
  const elapsed = useRef(0);
  const readyRef = useRef(progress.ready);
  readyRef.current = progress.ready;
  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;
  const finish = useCallback(() => {
    if (done.current) return;
    done.current = true;
    onDone();
  }, [onDone]);

  const studioLen = reducedMotion ? STUDIO_REDUCED_S : STUDIO_SECONDS;
  const len = reducedMotion ? REDUCED_CARD_S : BAR_SECONDS;
  const studioRef = useRef(studioLen);
  studioRef.current = studioLen;

  /** Keep music aligned with the loading milestones without restarting the menu soundtrack. */
  const joinMusic = useCallback(() => {
    const e = elapsed.current - studioRef.current; // seconds since the first poster appeared (negative during the studio logo)
    if (reducedRef.current) {
      audio.setMusic("menu", { bar: 0, delay: Math.max(0.05, -e) });
      return;
    }
    if (e < 0.25) {
      audio.setMusic("menu", { bar: 0, delay: Math.max(0.1, -e + 0.05) });
      return;
    }
    const next = Math.min(
      OPENING_SCENES.length,
      Math.floor(e / BAR_SECONDS) + 1,
    ); // 4 = the first bar of the loop
    audio.setMusic("menu", {
      bar: next,
      delay: Math.max(0.02, next * BAR_SECONDS - e),
    });
  }, [audio]);

  // Sound is opt-in: a browser only starts audio after a user gesture, so the opening never tries to autoplay. The button unlocks the engine
  // and joins the music at the next bar line; pressing it again mutes (the engine fades the master gain and stops the scheduler).
  const toggleSound = async () => {
    if (soundOn) {
      update({ muted: true });
      setSoundOn(false);
      return;
    }
    update({ muted: false });
    const ok = await unlockAudio();
    audio.apply({ ...settings, muted: false });
    setSoundOn(ok);
    if (ok) joinMusic();
  };
  useEffect(() => {
    // replaying the opening with sound already on: the music starts with the first poster
    if (!settings.muted && audio.state === "running") {
      setSoundOn(true);
      joinMusic();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // clock: requestAnimationFrame, throttled to ~15 state updates/s; cancelled on unmount
  useEffect(() => {
    const t0 = performance.now();
    let raf = 0,
      lastTick = -1,
      endAt = -1;
    const total = studioLen + PHYSICISTS.length * len;
    const loop = () => {
      const s = Math.max(0, (performance.now() - t0) / 1000); // one clock for everything (the rAF timestamp can use another origin)
      elapsed.current = s;
      const tick = Math.floor(s * 15);
      if (tick !== lastTick) {
        lastTick = tick;
        setT(s);
      }
      if (s >= total) {
        if (endAt < 0) {
          endAt = s;
          setT(s);
        } // the bar and the percentage show the end of the sequence (100 %) for a moment, even though state updates are throttled
        if (s >= endAt + END_HOLD_S) {
          if (readyRef.current || s >= total + FINAL_WAIT_S) {
            finish();
            return;
          }
          setHolding(true);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [studioLen, len, finish]);

  // skip: Escape / Enter / Space / any letter key and any pointer press, except on the opening's own controls.
  // A layout effect: the listeners exist from the very commit that shows the opening, so a key pressed in the first frames (before passive effects would run
  // on a busy page) is never lost.
  useLayoutEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab") {
        const controls = [
          ...document.querySelectorAll<HTMLElement>(
            ".opening-ui button, .opening-ui input",
          ),
        ];
        const first = controls[0],
          last = controls[controls.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
      if (
        e.key === "Escape" ||
        (!NON_SKIP_KEYS.has(e.key) &&
          !(e.target as Element | null)?.closest?.("[data-opening-ui]"))
      )
        finish();
    };
    const onPtr = (e: PointerEvent) => {
      if (!(e.target as Element | null)?.closest?.("[data-opening-ui]"))
        finish();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPtr);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPtr);
    };
  }, [finish]);

  const inStudio = t < studioLen;
  const posterTime = Math.max(0, t - studioLen);
  const index = Math.min(PHYSICISTS.length - 1, Math.floor(posterTime / len));
  const showPrevious = !reducedMotion && index > 0 && posterTime - index * len < 0.6;
  // This bar describes the cinematic, not network loading. Pending resources have their own status text.
  const percent = inStudio ? 0 : 25 * (index + 1);
  return (
    <div
      className="opening cinematic-opening"
      role="dialog"
      aria-modal="true"
      aria-label="Opening sequence — press any key or tap to skip"
      data-scene={inStudio ? "studio" : PHYSICISTS[index].id}
      data-reduced={reducedMotion ? "" : undefined}
    >
      {inStudio && <section className="studio" aria-label="GTU QOS GAMES PRESENTS" data-reduced={reducedMotion ? "" : undefined}>
        <StudioLogo className="studio-logo" />
        <p className="sr-only">GTU QOS GAMES PRESENTS</p>
      </section>}
      <div
        className="opening-gallery"
        aria-label="The ideas behind Quantum City"
      >
        {PHYSICISTS.map((p, i) => (
          <Poster
            key={p.id}
            p={p}
            index={i}
            reduced={reducedMotion}
            state={inStudio ? "idle" : i === index ? "active" : showPrevious && i === index - 1 ? "leaving" : i < index ? "done" : "idle"}
          />
        ))}
      </div>
      <div className="opening-ui" data-opening-ui>
        <button
          className="ghost small"
          onClick={() => void toggleSound()}
          aria-pressed={soundOn}
          aria-label={soundOn ? "Mute sound" : "Turn sound on"}
        >
          <Icon name={soundOn ? "volume" : "mute"} />{" "}
          {soundOn ? "Mute" : "Turn sound on"}
        </button>
        {soundOn && (
          <input
            className="opening-volume"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.master}
            aria-label="Volume"
            onChange={(e) => update({ master: Number(e.target.value) })}
          />
        )}
        <button
          className="primary"
          autoFocus
          onClick={finish}
          aria-label="Skip Intro"
        >
          <Icon name="skip" /> Skip Intro
        </button>
      </div>
      <footer className="opening-foot">
        <div className="loadrow">
          <Logo className="opening-logo" />
          <p className="opening-hint">Press any key or tap to skip</p>
          <span className="loadtext">
            {holding ? "Preparing the game…" : inStudio ? "Presents" : "Quantum City"}
          </span>
          <span className="loadpct" aria-hidden="true">
            {percent}%
          </span>
        </div>
        <div
          className="loadseg"
          role="progressbar"
          aria-label="Intro progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-valuetext={
            holding
              ? `Preparing the game: ${progress.done} of ${progress.total} resources ready`
              : inStudio ? "Studio introduction: 0 percent of the intro" : `${PHYSICISTS[index].name}: ${percent} percent of the intro`
          }
          data-state={
            holding ? "waiting" : progress.ready ? "ready" : "loading"
          }
          data-tasks={`${progress.done}/${progress.total}`}
        >
          <span
            className="intro-progress-fill"
            style={{ width: `${percent}%` }}
          />
        </div>
      </footer>
    </div>
  );
}
