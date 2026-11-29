// Production check of the PUBLISHED game, in the engine chosen with QTA6_BROWSER (chromium|firefox|webkit; "WebKit" = Playwright's build, not Safari).
//   node e2e/live_check.cjs <base-url> [--out file.json]      checks the real URL (used by the Pages workflow after a deployment, and by hand)
//   node e2e/live_check.cjs <base-url> --simulate             answers requests for that URL from dist/ with GitHub-Pages semantics (unknown path -> 404.html with
//                                                             status 404). It validates this script and the build offline; it is NEVER a substitute for a real run.
//   node e2e/live_check.cjs --serve                           serves dist/ under /QTA6/ on a real local socket (127.0.0.2:4201) with the same Pages
//                                                             semantics and checks that (the 404 forward is skipped: it needs a *.github.io host name)
// It plays no mission to the end (the campaign playthrough is the job of e2e/campaign.cjs); it checks what a visitor meets first: the opening, the menu, the
// deep links (#/city, #/demo, #/lab, #/codex, a locked mission), a reload on a deep link, the 404 fallback, the data file, the honest "no backend" sandbox,
// and that no request fails and no error is logged.
const fs = require("fs");
const path = require("path");
const browsers = require("./browsers.cjs");

const args = process.argv.slice(2);
const serve = args.includes("--serve");
const base = serve ? "http://127.0.0.2:4201/QTA6/" : (args.find((a) => /^https?:\/\//.test(a)) || "").replace(/\/?$/, "/");
const simulate = args.includes("--simulate");
const outArg = args.indexOf("--out");
const outFile = outArg >= 0 ? args[outArg + 1] : null;
if (!base) { console.error("usage: node e2e/live_check.cjs <https://host/path/> [--simulate] [--out file.json]   |   node e2e/live_check.cjs --serve"); process.exit(2); }
const DIST = process.env.QTA6_DIST ? path.resolve(process.env.QTA6_DIST) : path.resolve(__dirname, "../dist"); // QTA6_DIST: check another build, e.g. an extracted release archive
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".woff": "font/woff", ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".png": "image/png", ".webp": "image/webp" };

const checks = [];
const record = (name, ok, detail = "") => { checks.push({ name, ok: !!ok, detail }); console.log(`${ok ? "  ✓" : "  ✗"} ${name}${detail ? ` — ${detail}` : ""}`); };

/** A real local HTTP server with GitHub-Pages semantics: the site lives under /QTA6/, an unknown path answers 404.html with status 404. */
function startPagesServer() {
  const u = new URL(base);
  const server = require("http").createServer((req, res) => {
    const url = decodeURIComponent(req.url.split("?")[0]);
    const send = (status, file) => { res.writeHead(status, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" }); fs.createReadStream(file).pipe(res); };
    if (!url.startsWith(u.pathname)) { res.writeHead(404); res.end("Site not found"); return; }
    let rel = url.slice(u.pathname.length) || "index.html"; if (rel.endsWith("/")) rel += "index.html";
    const f = path.join(DIST, rel);
    if (f.startsWith(DIST) && fs.existsSync(f) && fs.statSync(f).isFile()) send(200, f); else send(404, path.join(DIST, "404.html"));
  });
  return new Promise((r) => server.listen(4201, "127.0.0.2", () => r(server)));
}

async function simulateRoutes(ctx) {
  const u = new URL(base);
  await ctx.route(`${u.origin}/**`, async (route) => {
    const url = new URL(route.request().url());
    if (!url.pathname.startsWith(u.pathname)) return route.fulfill({ status: 404, contentType: "text/html", body: "Site not found (outside the project path)" });
    let rel = decodeURIComponent(url.pathname.slice(u.pathname.length)) || "index.html";
    if (rel.endsWith("/")) rel += "index.html";
    const f = path.join(DIST, rel);
    if (f.startsWith(DIST) && fs.existsSync(f) && fs.statSync(f).isFile()) return route.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || "application/octet-stream", body: fs.readFileSync(f) });
    return route.fulfill({ status: 404, contentType: "text/html; charset=utf-8", body: fs.readFileSync(path.join(DIST, "404.html")) }); // GitHub Pages serves 404.html with status 404
  });
}

(async () => {
  const pagesServer = serve ? await startPagesServer() : null;
  const browser = await browsers.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  if (simulate) await simulateRoutes(ctx);
  const issues = [], failed = [], cancelled = [];
  const watch = (page) => {
    // a heartbeat: gaps longer than 0.8 s in the page's own timers show a frozen or throttled page, as opposed to a network stall
    page.addInitScript(() => { window.__gaps = []; let last = performance.now(); setInterval(() => { const n = performance.now(); if (n - last > 800) window.__gaps.push([Math.round(last), Math.round(n - last)]); last = n; }, 100); }).catch(() => undefined);
    page.on("response", (r) => { if (r.status() >= 400 && !/\/(no-such-page|city|demo|lab|codex)(\/|$)/.test(new URL(r.url()).pathname.replace(new URL(base).pathname, "/"))) failed.push(`${r.status()} ${r.url()}`); });
    // a request cancelled because this script reloaded or closed the page (a lazy chunk still in flight) is not a failure of the site
    page.on("requestfailed", (r) => { const why = (r.failure() || {}).errorText || ""; if (/cancel|abort/i.test(why)) cancelled.push(r.url()); else failed.push(`failed ${r.url()} ${why}`); });
    page.on("pageerror", (e) => issues.push(`pageerror: ${e}`));
    page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|downloadable font/.test(m.text())) issues.push(`console error: ${m.text()}`); });
  };
  const heading = (page) => page.locator("#main h1").first().textContent({ timeout: 4000 }).catch(() => "");
  const waitHeading = async (page, re, ms = 20000) => { try { await page.waitForFunction((src) => new RegExp(src).test(document.querySelector("#main h1")?.textContent || ""), re.source, { timeout: ms }); return true; } catch { return false; } };
  // Skips the opening like a visitor would (Escape) and returns how many presses it took; it must really be gone, the heading behind it already says "Main menu".
  const presses = [];
  const skipOpening = async (page) => {
    try { await page.locator(".opening").waitFor({ timeout: 8000 }); } catch { return 0; }
    for (let n = 1; n <= 8; n++) {
      await page.keyboard.press("Escape");
      if (await page.locator(".opening").waitFor({ state: "detached", timeout: 1500 }).then(() => true, () => false)) { presses.push(n); return n; }
    }
    presses.push(-1); return -1;
  };
  const open = async (hash, { skip = true } = {}) => {
    const page = await ctx.newPage(); watch(page);
    const resp = await page.goto(base + hash, { waitUntil: "domcontentloaded" });
    if (skip) await skipOpening(page);
    return { page, resp };
  };
  const out = { url: base, simulated: simulate, browser: browsers.name, when: new Date().toISOString() };

  // 1. first visit: the opening plays first and can be skipped, the menu follows
  {
    const { page, resp } = await open("", { skip: false });
    record("the page answers 200", resp && resp.status() === 200, `status ${resp && resp.status()}`);
    let opening = true; try { await page.locator(".opening").waitFor({ timeout: 8000 }); } catch { opening = false; }
    record("the cinematic opening plays first (no menu behind it)", opening);
    const n = await skipOpening(page);
    record("pressing Escape skips the opening at once (it is really gone, not only hidden)", n >= 1, n >= 1 ? `${n} press${n === 1 ? "" : "es"}` : "never skipped");
    record("skipping the opening reaches the main menu", await waitHeading(page, /Main menu/));
    const btnErr = [];
    const btn = (re) => page.getByRole("button", { name: re }).first().waitFor({ timeout: 8000 }).then(() => true, async (e) => { btnErr.push(String(e).split("\n")[0].slice(0, 80) + " " + JSON.stringify(await page.evaluate(() => { const b = [...document.querySelectorAll("button")].find((x) => /^Play/.test(x.textContent.trim())); return b ? { name: b.textContent.trim().slice(0, 30), inert: !!b.closest("[inert]"), ariaHidden: !!b.closest("[aria-hidden=true]"), disabled: b.disabled, hidden: !!b.closest("[hidden]"), dialogs: document.querySelectorAll("[role=dialog]").length, modal: [...document.querySelectorAll("[aria-modal=true]")].map((x) => x.className) } : "no play button"; }).catch((x) => String(x)))); return false; });
    const hasPlay = await btn(/^City Map$|^Continue Game$|^New Game$/), hasDemo = await btn(/Quick Demo/i);
    record("the main menu offers Play and Quick Demo", hasPlay && hasDemo, hasPlay && hasDemo ? "" : `play=${hasPlay} demo=${hasDemo} err=${btnErr.join(" / ")}; state: ${JSON.stringify(await page.evaluate(() => { const b = [...document.querySelectorAll("button")].find((x) => /^Play/.test(x.textContent.trim())); const cs = b && getComputedStyle(b); const r = b && b.getBoundingClientRect(); let anc = []; for (let e = b; e; e = e.parentElement) { const c = getComputedStyle(e); if (c.visibility !== "visible" || c.display === "none" || e.hasAttribute("hidden") || e.hasAttribute("inert")) anc.push(e.tagName + "." + e.className + (e.hasAttribute("inert") ? "[inert]" : "") + (e.hasAttribute("hidden") ? "[hidden]" : "") + ":" + c.visibility + "/" + c.display); } return { vis: document.visibilityState, opening: !!document.querySelector(".opening"), rect: r && [r.width, r.height], cs: cs && [cs.visibility, cs.display, cs.opacity], anc }; }).catch((e) => String(e)))}`);
    record("document title is the game's", /QTA6/.test(await page.title()), await page.title());
    await page.close();
  }
  // 2. deep links
  for (const [hash, re, label] of [["#/city", /City map/, "city map"], ["#/demo", /City map/, "Quick Demo"], ["#/lab", /Circuit Lab/, "Circuit Lab"], ["#/codex", /Quantum Codex/, "Quantum Codex"], ["#/sandbox", /Scientific sandbox/, "Sandbox"]]) {
    const { page } = await open(hash);
    record(`deep link ${hash} opens the ${label}`, await waitHeading(page, re), (await heading(page)) || "");
    // the heading changes at once; the screen itself may be a lazily loaded chunk: it must really appear (no "Loading…" placeholder left after a few seconds)
    const filled = await page.waitForFunction(() => !/Loading…/.test(document.querySelector("#main")?.innerText || ""), null, { timeout: 15000 }).then(() => true, () => false);
    record(`  … and its content is there (not stuck on "Loading…")`, filled);
    if (hash === "#/sandbox") {
      // the Sandbox is a lazy chunk; innerText is what the player reads (the panel title is upper-cased by CSS, hence /i)
      const said = await page.waitForFunction(() => /live sandbox unavailable/i.test(document.querySelector("#main")?.innerText || ""), null, { timeout: 15000 }).then(() => true, () => false);
      record("the Sandbox says honestly that no backend is reachable (static hosting)", said, said ? "" : `main text: ${JSON.stringify(((await page.locator("#main").innerText().catch(() => "")) || "").replace(/\s+/g, " ").slice(0, 160))}; issues: ${issues.slice(-2).join(" | ")}; page: ${JSON.stringify(await page.evaluate(() => ({ vis: document.visibilityState, now: Math.round(performance.now()), gaps: window.__gaps, chunks: performance.getEntriesByType("resource").filter((e) => /assets\/(Sandbox|MissionScreen|Settings|Codex|Credits|CircuitLab)/.test(e.name)).map((e) => `${e.name.split("/").pop().split("-")[0]}:${Math.round(e.startTime)}-${Math.round(e.responseEnd)}`) })).catch((e) => String(e)))}`);
    }
    if (hash === "#/city") {
      await page.reload({ waitUntil: "domcontentloaded" });
      await skipOpening(page);
      const back = await waitHeading(page, /City map/);
      record("reloading on #/city stays on the city map (no 404)", back, back ? "" : `heading=${JSON.stringify(await heading(page))} url=${page.url()} opening=${await page.locator(".opening").count()} text=${JSON.stringify(((await page.locator("#main").innerText().catch(() => "")) || "").replace(/\s+/g, " ").slice(0, 120))}`);
    }
    await page.close();
  }
  {
    const { page } = await open("#/mission/N1");
    const ok = await waitHeading(page, /City map/);
    const txt = await page.locator("#main").innerText().catch(() => "");
    record("a link to the final mission N1 does not skip the unlock chain (stays on the map, says locked)", ok && /locked/i.test(txt));
    await page.close();
  }
  // 3. 404 fallback: an unknown path serves the friendly page; a known game path is forwarded to its hash route
  {
    const page = await ctx.newPage(); watch(page);
    const resp = await page.goto(base + "no-such-page", { waitUntil: "domcontentloaded" });
    const body = await page.locator("body").innerText();
    record("an unknown path shows the game's own 404 page with a link back", resp && resp.status() === 404 && /not part of the game/.test(body) && (await page.locator("a#play").count()) === 1, `status ${resp && resp.status()}`);
    await page.close();
    if (serve) record("a plain path /city is forwarded to #/city (needs a *.github.io host name: checked in the simulated and the live run)", true, "skipped for the local socket server");
    else {
      const p2 = await ctx.newPage(); watch(p2);
      await p2.goto(base + "city", { waitUntil: "domcontentloaded" });
      await skipOpening(p2);
      record("a plain path /city is forwarded to #/city", await waitHeading(p2, /City map/) && /#\/city/.test(p2.url()), p2.url());
      await p2.close();
    }
  }
  // 4. data file
  {
    const page = await ctx.newPage(); watch(page);
    await page.goto(base + "404.html", { waitUntil: "domcontentloaded" }).catch(() => null); // any page of the site: fetch() from it is routed and same-origin
    const r = await page.evaluate(async (u) => { const x = await fetch(u); let n = 0; try { n = (await x.json()).missions.length; } catch { /* */ } return { ok: x.ok, status: x.status, n, enc: x.headers.get("content-encoding") }; }, base + "data/campaign.json");
    record("data/campaign.json is served and parses", r.ok && r.n >= 29, `status ${r.status}, ${r.n} missions, content-encoding: ${r.enc || "none visible to the page"}`);
    await page.close();
  }
  record("no failed request (other than the deliberate 404 probes)", failed.length === 0, failed.slice(0, 4).join(" | ") || (cancelled.length ? `${cancelled.length} in-flight chunk request(s) cancelled by this script's own reloads, not counted` : ""));
  record("no uncaught error and no console error", issues.length === 0, issues.slice(0, 3).join(" | "));
  await browser.close();
  if (pagesServer) pagesServer.close();
  out.skipPresses = presses; out.checks = checks; out.passed = checks.every((c) => c.ok);
  if (outFile) { fs.mkdirSync(path.dirname(path.resolve(outFile)), { recursive: true }); fs.writeFileSync(outFile, JSON.stringify(out, null, 2)); }
  console.log(`\n${browsers.name}${simulate ? " (simulated Pages)" : serve ? " (local Pages-like server)" : ""}: ${checks.filter((c) => c.ok).length}/${checks.length} checks passed`);
  process.exit(out.passed ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
