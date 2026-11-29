import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach } from "vitest";
import { cleanup } from "@testing-library/react";

// the game keeps its address bar (#/city, #/demo ...) in step with the screen; every test starts from a bare address, as a first visit would
beforeEach(() => { try { window.history.replaceState(null, "", "/"); } catch { /* not a browser-like window */ } });
afterEach(() => cleanup());
