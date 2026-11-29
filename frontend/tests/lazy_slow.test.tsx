// A chunk that never arrives (stalled connection) must not leave an endless "Loading…": after a while the placeholder says so and offers a reload.
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SLOW_MS, lazyScreen } from "../src/screens/lazy";

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

describe("lazy screen wrapper", () => {
  it("shows Loading… first, then an honest slow-connection message with a reload button", async () => {
    const Never = lazyScreen<{ onClose: () => void }>(() => new Promise(() => undefined));
    render(<Never onClose={() => undefined} />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading…");
    await act(async () => { await vi.advanceTimersByTimeAsync(SLOW_MS + 100); });
    expect(screen.getByRole("status")).toHaveTextContent(/taking long to load/);
    expect(screen.getByRole("button", { name: /Reload the page/ })).toBeInTheDocument();
  });

  it("a chunk that arrives in time shows the screen and never the slow message", async () => {
    const Quick = lazyScreen<{ onClose: () => void }>(() => Promise.resolve(() => <p>quick screen</p>));
    render(<Quick onClose={() => undefined} />);
    await act(async () => { await vi.advanceTimersByTimeAsync(50); });
    expect(screen.getByText("quick screen")).toBeInTheDocument();
    await act(async () => { await vi.advanceTimersByTimeAsync(SLOW_MS + 100); });
    expect(screen.queryByText(/taking long/)).not.toBeInTheDocument();
  });

  it("a chunk that fails to load also ends in the message instead of a silent Loading…", async () => {
    const Broken = lazyScreen<{ onClose: () => void }>(() => Promise.reject(new Error("network")));
    render(<Broken onClose={() => undefined} />);
    await act(async () => { await vi.advanceTimersByTimeAsync(50); });
    expect(screen.getByRole("status")).toHaveTextContent(/taking long to load/);
  });
});

// The race that made a deep link to a lazily loaded screen (for example #/sandbox) sometimes stay on "Loading…" for ever: the chunk finished loading between
// the render of the placeholder and the run of its effect, and an effect that finds the screen already loaded must still re-render.
import { createRoot } from "react-dom/client";
import { useLayoutEffect } from "react";
import { waitFor } from "@testing-library/react";

describe("lazy screen: chunk finishing between render and effect", () => {
  it("still shows the screen", async () => {
    vi.useRealTimers();
    const g = globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean };
    const before = g.IS_REACT_ACT_ENVIRONMENT; g.IS_REACT_ACT_ENVIRONMENT = false; // plain React scheduling, as in a browser
    let release!: () => void;
    const Late = lazyScreen<{ onClose: () => void }>(() => new Promise((res) => { release = () => res(() => <p>late screen is here</p>); }));
    void Late.preload(); // the chunk request is already in flight (the opening and the idle warm-up do this), not finished
    // a sibling whose LAYOUT effect lets the chunk finish: layout effects run in the commit, before the placeholder's passive effect
    const Releaser = () => { useLayoutEffect(() => { release(); }, []); return null; };
    const host = document.createElement("div"); document.body.appendChild(host);
    const root = createRoot(host);
    root.render(<><Releaser /><Late onClose={() => undefined} /></>);
    try { await waitFor(() => expect(host.textContent).toContain("late screen is here"), { timeout: 3000 }); }
    finally { root.unmount(); host.remove(); g.IS_REACT_ACT_ENVIRONMENT = before; }
  });
});
