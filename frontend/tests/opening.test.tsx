// Unified opening: keep the illustration, loading, skip, reduced-motion and readiness coverage.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, fireEvent, render, screen } from "@testing-library/react";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import App from "../src/App";
import {
  BAR_SECONDS,
  OPENING_DURATION,
  REDUCED_CARD_S,
  STUDIO_SECONDS,
  STUDIO_REDUCED_S,
} from "../src/screens/Opening";
import { PHYSICISTS } from "../src/art/physicists";
import { WARM_TIMEOUT_MS, warmLazyModules } from "./warm";
beforeAll(async () => {
  await warmLazyModules();
}, WARM_TIMEOUT_MS);
const data = JSON.parse(
  readFileSync(resolve(process.cwd(), "public/data/campaign.json"), "utf8"),
);
const dialog = () => screen.queryByRole("dialog", { name: /Opening sequence/ });
const bar = () => screen.getByRole("progressbar", { name: "Intro progress" });
const percent = () => Number(bar().getAttribute("aria-valuenow"));
const tick = async (seconds: number) => {
  for (let left = seconds; left > 1e-9; left -= 0.25)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(Math.min(0.25, left) * 1000);
    });
};
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.useFakeTimers({
    toFake: [
      "setTimeout",
      "clearTimeout",
      "setInterval",
      "clearInterval",
      "requestAnimationFrame",
      "cancelAnimationFrame",
      "performance",
    ],
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  delete (window as unknown as { matchMedia?: unknown }).matchMedia;
});
describe("studio and sequential scientists", () => {
  it("shows the studio logo, single bar and immediate Skip Intro", () => {
    render(<App initialData={data} />);
    expect(dialog()).toHaveAttribute("data-scene", "studio");
    expect(
      document.querySelectorAll('.poster[data-state="active"]'),
    ).toHaveLength(0);
    expect(document.querySelector(".studio svg")).toBeInTheDocument();
    expect(screen.getAllByRole("progressbar")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Skip Intro" })).toBeEnabled();
    expect(document.querySelector("main")).toHaveAttribute("inert");
  });
  it("keeps one canvas and preloaded original portraits throughout the sequence", async () => {
    render(<App initialData={data} />);
    const canvas = dialog();
    for (let i = 0; i < 4; i++) {
      await tick(BAR_SECONDS - 0.1);
      expect(dialog()).toBe(canvas);
      expect(canvas!.querySelectorAll(".poster")).toHaveLength(4);
    }
  });
  it("preserves the four scientists' names and subtitles", () => {
    render(<App initialData={data} />);
    for (const p of PHYSICISTS) {
      expect(dialog()).toHaveTextContent(p.name);
      expect(dialog()).toHaveTextContent(p.subtitle);
    }
  });
  it("keeps the original illustrations and typeset mathematics", async () => {
    render(<App initialData={data} />);
    await tick(1);
    expect(document.querySelectorAll(".poster-fig svg")).toHaveLength(4);
    expect(
      document.querySelectorAll(".poster-math .katex").length,
    ).toBeGreaterThan(5);
    expect(document.querySelector(".poster-bg svg text")).toBeNull();
  });
  it("opens the main menu automatically with no confirmation", async () => {
    render(<App initialData={data} />);
    await tick(OPENING_DURATION + 0.5);
    expect(dialog()).not.toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Main menu" }),
    ).toBeInTheDocument();
  });
  it("skips immediately on the very first frame without modifying a save", () => {
    const save = JSON.stringify({
      schema: "qta6.save/2",
      completed: { A1: { best_score: 85, attempts: 2 } },
      failures: {},
      difficulty: "beginner",
      tutorial_done: true,
    });
    localStorage.setItem("qta6.save", save);
    render(<App initialData={data} />);
    const before = localStorage.getItem("qta6.save");
    fireEvent.click(screen.getByRole("button", { name: "Skip Intro" }));
    expect(dialog()).not.toBeInTheDocument();
    expect(localStorage.getItem("qta6.save")).toBe(before);
  });
  it("skips with Escape at every stage", async () => {
    for (const at of [0, 1, 3, 6, 9]) {
      sessionStorage.clear();
      const { unmount } = render(<App initialData={data} />);
      await tick(at);
      fireEvent.keyDown(window, { key: "Escape" });
      expect(dialog()).not.toBeInTheDocument();
      unmount();
    }
  });
  it("preserves a shorter, still illustrated reduced-motion opening", async () => {
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      writable: true,
      value: (q: string) => ({
        matches: q.includes("reduce"),
        media: q,
        addEventListener() {},
        removeEventListener() {},
      }),
    });
    render(<App initialData={data} />);
    expect(dialog()).toHaveAttribute("data-reduced");
    expect(document.querySelectorAll(".poster[data-reduced]")).toHaveLength(4);
    await tick(STUDIO_REDUCED_S + 4 * REDUCED_CARD_S + 0.5);
    expect(dialog()).not.toBeInTheDocument();
  });
});
describe("one stepped loading track", () => {
  it("advances through exactly 25, 50, 75 and 100 percent", async () => {
    render(<App initialData={data} />);
    await tick(STUDIO_SECONDS + 0.2);
    const marks = [percent()];
    for (let i = 0; i < 3; i++) {
      await tick(BAR_SECONDS);
      marks.push(percent());
    }
    expect(marks).toEqual([25, 50, 75, 100]);
  });
  it("uses one continuous fill instead of four segments", async () => {
    render(<App initialData={data} />);
    await tick(STUDIO_SECONDS + 0.2);
    expect(bar().querySelectorAll(".intro-progress-fill")).toHaveLength(1);
    expect(bar().querySelector(".seg")).toBeNull();
    expect(
      bar().querySelector<HTMLElement>(".intro-progress-fill")!.style.width,
    ).toBe("25%");
  });
  it("shows the percentage alongside the loading label", async () => {
    render(<App initialData={data} />);
    await tick(4);
    expect(dialog()!.querySelector(".loadtext")).toHaveTextContent(
      "Quantum City",
    );
    expect(dialog()!.querySelector(".loadpct")).toHaveTextContent(
      `${percent()}%`,
    );
  });
  it("records all four actual loading prerequisites", async () => {
    render(<App initialData={data} />);
    await tick(0.5);
    expect(bar()).toHaveAttribute("data-tasks", "4/4");
    expect(bar()).toHaveAttribute("data-state", "ready");
  });
  it("honestly reports a pending resource and bounds the automatic wait", async () => {
    const math = await import("../src/math");
    vi.spyOn(math, "whenMathReady").mockReturnValue(
      new Promise<void>(() => undefined),
    );
    render(<App initialData={data} />);
    await tick(OPENING_DURATION + 3);
    expect(bar()).toHaveAttribute("data-state", "waiting");
    expect(bar()).toHaveAttribute(
      "aria-valuetext",
      expect.stringMatching(/Preparing the game: 3 of 4/),
    );
    expect(percent()).toBe(100);
    await tick(12);
    expect(dialog()).not.toBeInTheDocument();
  });
  it("keeps scene progress separate from pending real resources", async () => {
    const math = await import("../src/math");
    vi.spyOn(math, "whenMathReady").mockReturnValue(
      new Promise<void>(() => undefined),
    );
    render(<App initialData={data} />);
    for (let i = 0; i < 4; i++) {
      await tick(2);
      const done = Number(bar().getAttribute("data-tasks")!.split("/")[0]);
      expect(done).toBeLessThan(4);
      expect([0, 25, 50, 75, 100]).toContain(percent());
    }
  });
  it("can skip even when mathematics loading never finishes", async () => {
    const math = await import("../src/math");
    vi.spyOn(math, "whenMathReady").mockReturnValue(
      new Promise<void>(() => undefined),
    );
    render(<App initialData={data} />);
    fireEvent.click(screen.getByRole("button", { name: "Skip Intro" }));
    expect(dialog()).not.toBeInTheDocument();
  });
  it("has sound opt-in from the first render and no mandatory start action", () => {
    render(<App initialData={data} />);
    expect(screen.getByRole("button", { name: "Turn sound on" })).toBeEnabled();
    expect(
      screen.queryByRole("slider", { name: "Volume" }),
    ).not.toBeInTheDocument();
    expect(dialog()).not.toHaveTextContent(
      "quantum error detection · mitigation · correction",
    );
  });
});

describe("opening keyboard access", () => {
  it("traps Tab between the opening controls and Escape works while a control has focus", () => {
    render(<App initialData={data} />);
    const skip = screen.getByRole("button", { name: "Skip Intro" }),
      sound = screen.getByRole("button", { name: "Turn sound on" });
    expect(skip).toHaveFocus();
    fireEvent.keyDown(skip, { key: "Tab" });
    expect(sound).toHaveFocus();
    fireEvent.keyDown(sound, { key: "Tab", shiftKey: true });
    expect(skip).toHaveFocus();
    fireEvent.keyDown(skip, { key: "Escape" });
    expect(dialog()).not.toBeInTheDocument();
  });
});

describe("menu title", () => {
  it("keeps the game branding and removes the old technical tagline without a replacement", () => {
    render(<App initialData={data} skipIntro />);
    expect(screen.getByRole("button", { name: "QTA6 — main menu" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Main menu" })).toBeInTheDocument();
    expect(document.querySelector(".tagline")).toBeNull();
    expect(document.body).not.toHaveTextContent("quantum error detection · mitigation · correction");
  });
});

describe("sequential cinematic timeline", () => {
  it("keeps the studio for 2.5 seconds, then pairs each original scientist with a quarter milestone on the same track", async () => {
    render(<App initialData={data} />);
    const originalBar=bar();
    expect(percent()).toBe(0); await tick(2.25); expect(dialog()).toHaveAttribute('data-scene','studio');
    await tick(.5);
    for(const [i,id]of ['bohr','feynman','bell','shor'].entries()){
      if(i)await tick(BAR_SECONDS);
      expect(dialog()).toHaveAttribute('data-scene',id);
      expect(document.querySelectorAll('.poster[data-state="active"]')).toHaveLength(1);
      expect(document.querySelector('.poster[data-state="active"]')).toHaveAttribute('data-id',id);
      expect(bar()).toBe(originalBar);expect(percent()).toBe((i+1)*25);
    }
  });
});
