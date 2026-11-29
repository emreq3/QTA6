// Automatic layout audit of every screen and state at widths 390, 768, 1280 and 1920 px (real browser, QTA6_BROWSER selects the engine).
// Usage: node e2e/layout_audit.cjs [baseUrl] [--widths=390,1280] [--only=regex]    (build first: npm run build; serve: npx vite preview --port 4173)
// Output: results/e2e/layout/<screen>_<width>.png and results/e2e/layout/report.json; exit code 1 when any problem is found.
//
// Checks (function `probe`, runs in the page):
//   h-scroll      the page scrolls horizontally
//   clipped-text  an element with its own text whose content is wider/taller than its box
//   text-outside  the text of an element extends beyond the nearest ancestor (or itself) with a visible background or border
//   sticks-out    a descendant rect leaves its .panel/.card/.metric/button by more than 2 px
//   label-align   a checkbox/radio and the first line of its label text differ in vertical centre by more than 3 px
//   overlap       two in-flow siblings of a flex/grid container intersect by more than 2 px in both axes
// Exclusions: <svg> internals, aria-hidden, .sr-only, [hidden], .katex internals, closed <details>, absolute/fixed elements for sticks-out
// and overlap, ellipsis text, scroll containers for text-outside.
const fs = require("fs");
const path = require("path");
const browsers = require("./browsers.cjs");
const { drivers, loadCampaign } = require("./drivers.cjs");
const { attachIssues, gotoApp } = require("./common.cjs");

const OUT = path.resolve(__dirname, "../../results/e2e/layout");
const arg = (n) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || "").split("=")[1];
const WIDTHS = (arg("widths") || "390,768,1280,1920").split(",").map(Number);
const ONLY = arg("only") ? new RegExp(arg("only")) : null;
const HEIGHT = (w) => (w <= 430 ? 844 : w <= 800 ? 1024 : 900);
const BASE = process.argv.slice(2).find((a) => !a.startsWith("--")) || "http://127.0.0.1:4173/";

/** Runs inside the page. Returns a list of problems. */
function probe() {
  const T = 1.5, out = [];
  const cssPath = (el) => { const p = []; for (let e = el; e && e !== document.body && p.length < 4; e = e.parentElement) { const c = typeof e.className === "string" ? e.className.trim().split(/\s+/).filter(Boolean).slice(0, 2).join(".") : ""; p.unshift(e.tagName.toLowerCase() + (c ? "." + c : "")); } return p.join(" > "); };
  const R = (el) => el.getBoundingClientRect();
  const inSvg = (el) => !!el.closest("svg") && el.tagName.toLowerCase() !== "svg";
  // content of a closed <details> (except its <summary>) is not rendered, but Chromium still reports rects for it
  const inClosedDetails = (el) => { for (let d = el.parentElement && el.parentElement.closest("details"); d; d = d.parentElement && d.parentElement.closest("details")) { if (!d.open) { const sm = d.querySelector(":scope > summary"); if (!(sm && sm.contains(el))) return true; } } return false; };
  const skip = (el) => !!el.closest("[aria-hidden=true], .sr-only, .katex, [hidden], .bg") || inSvg(el) || inClosedDetails(el);
  const visible = (el) => { const cs = getComputedStyle(el), r = R(el); return cs.display !== "none" && cs.visibility !== "hidden" && +cs.opacity > 0 && r.width > 1 && r.height > 1; };
  const live = (el) => !skip(el) && visible(el);
  const clips = (cs) => cs.overflowX !== "visible" || cs.overflowY !== "visible";
  const scrolls = (cs) => /(auto|scroll)/.test(cs.overflowX + cs.overflowY);
  const hasBox = (cs) => {
    const bg = cs.backgroundColor, bgOn = bg && bg !== "transparent" && !/rgba\(\s*\d+,\s*\d+,\s*\d+,\s*0\s*\)/.test(bg);
    const bw = ["Top", "Right", "Bottom", "Left"].some((s) => parseFloat(cs["border" + s + "Width"]) > 0 && cs["border" + s + "Style"] !== "none");
    return bgOn || bw || (cs.backgroundImage && cs.backgroundImage !== "none");
  };
  const ownText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  const textRect = (el) => {
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
    for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent.trim()) { const g = document.createRange(); g.selectNodeContents(n); for (const q of g.getClientRects()) if (q.width > 0 && q.height > 0) { l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom); } }
    return l === Infinity ? null : { left: l, top: t, right: r, bottom: b };
  };
  const push = (kind, el, extra) => out.push({ kind, sel: cssPath(el), text: (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 50), ...extra });
  const rr = (r) => [r.left, r.top, r.right, r.bottom].map(Math.round);

  if (document.documentElement.scrollWidth > document.documentElement.clientWidth) out.push({ kind: "h-scroll", scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth });

  const all = [...document.querySelectorAll("body *")].filter(live);
  for (const el of all) {
    const cs = getComputedStyle(el);
    if (!ownText(el) || el.matches("kbd, option, script, style")) continue;
    const tr = textRect(el);
    // clipped-text
    if (cs.display !== "inline" && cs.textOverflow !== "ellipsis" && !el.matches("input, textarea, select")) {
      const dw = el.scrollWidth - el.clientWidth, dh = el.scrollHeight - el.clientHeight;
      if (el.clientWidth > 0 && (dw > 1 || (dh > 1 && clips(cs) && !scrolls(cs)))) push("clipped-text", el, { scroll: [el.scrollWidth, el.scrollHeight], client: [el.clientWidth, el.clientHeight], overflow: cs.overflowX + "/" + cs.overflowY });
    }
    // text-outside: the nearest box (the element itself counts) must contain the text
    if (!tr) continue;
    let box = el, inScroller = false;
    for (; box && box !== document.body; box = box.parentElement) { const c = getComputedStyle(box); if (scrolls(c)) { inScroller = true; break; } if (hasBox(c)) break; }
    if (inScroller || !box || box === document.body) continue;
    const b = R(box);
    if (tr.left < b.left - T || tr.right > b.right + T || tr.top < b.top - 3 || tr.bottom > b.bottom + 3) push("text-outside", el, { text_box: rr(tr), box: rr(b), container: cssPath(box) });
    if (tr.right > innerWidth + T || tr.left < -T) { let sc = false; for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) if (scrolls(getComputedStyle(a)) && R(a).right <= innerWidth + T) { sc = true; break; } if (!sc) push("text-outside-viewport", el, { text_box: rr(tr), viewport: innerWidth }); }
  }

  // sticks-out of cards, panels, metrics, buttons
  for (const c of document.querySelectorAll(".panel, .card, .metric, .def-card, .def-slot, .def-shop-item, .region-card, button")) {
    if (!live(c)) continue;
    const cb = R(c);
    for (const ch of c.querySelectorAll("*")) {
      if (!live(ch)) continue;
      const cs = getComputedStyle(ch);
      if (cs.position === "absolute" || cs.position === "fixed") continue;
      let clipped = false;
      for (let a = ch.parentElement; a && a !== c; a = a.parentElement) if (clips(getComputedStyle(a)) || getComputedStyle(a).position === "absolute") { clipped = true; break; }
      if (clipped) continue;
      const r = R(ch);
      if (r.left < cb.left - 2 || r.right > cb.right + 2 || r.top < cb.top - 2 || r.bottom > cb.bottom + 2) push("sticks-out", ch, { rect: rr(r), parent: cssPath(c), parent_rect: rr(cb) });
    }
  }

  // label vs checkbox / radio
  for (const inp of document.querySelectorAll("input[type=checkbox], input[type=radio]")) {
    const lb = inp.closest("label") || (inp.id && document.querySelector(`label[for="${CSS.escape(inp.id)}"]`));
    if (!lb || !visible(lb) || skip(lb)) continue;
    let tr = null;
    const w = document.createTreeWalker(lb, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n && !tr; n = w.nextNode()) if (n.textContent.trim() && !n.parentElement.closest("svg, .sr-only")) { const g = document.createRange(); g.selectNodeContents(n); tr = [...g.getClientRects()].find((q) => q.width > 0); }
    const ir = R(inp);
    if (!tr || ir.width < 1) continue;
    const d = Math.abs((ir.top + ir.bottom) / 2 - (tr.top + tr.bottom) / 2);
    if (d > 3) push("label-align", lb, { dy: +d.toFixed(1), input: rr(ir), text_box: rr(tr) });
  }

  // overlapping siblings in flex/grid rows
  for (const p of document.querySelectorAll("body *")) {
    const pcs = getComputedStyle(p);
    if (!/flex|grid/.test(pcs.display) || !live(p) || p.closest("svg")) continue;
    const kids = [...p.children].filter((k) => { const c = getComputedStyle(k); return live(k) && !["absolute", "fixed", "sticky"].includes(c.position) && c.display !== "contents" && c.display !== "inline"; });
    for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) {
      const a = R(kids[i]), b = R(kids[j]);
      const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (ox > 2 && oy > 2) push("overlap", kids[i], { with: cssPath(kids[j]), a: rr(a), b: rr(b), overlap: [Math.round(ox), Math.round(oy)] });
    }
  }
  const seen = new Set();
  return out.filter((o) => { const k = o.kind + o.sel + (o.with || "") + o.text; if (seen.has(k)) return false; seen.add(k); return true; });
}

async function openAll(p) {
  await p.evaluate(() => document.querySelectorAll("details").forEach((d) => { d.open = true; }));
  await p.waitForFunction(() => !document.querySelector(".math-pending"), null, { timeout: 8000 }).catch(() => {});
  await p.waitForTimeout(250);
}

const data = loadCampaign();
const SAVE = JSON.stringify({ schema: "qta6.save/2", failures: {}, difficulty: "beginner", tutorial_done: true, completed: Object.fromEntries(data.missions.map((m) => [m.id, { best_score: 70, attempts: 1 }])) });
const SCREENS = [];
const screen = (name, run, opts = {}) => SCREENS.push({ name, run, ...opts });
const btn = (p, name) => p.getByRole("button", { name, exact: typeof name === "string" }).first();
const toMission = async (p, m) => {
  await btn(p, /^City Map$/).click();
  const d = data.districts.find((x) => x.id === m.district);
  const b = () => p.locator(`button[data-mission="${m.id}"]:visible`).first();
  if (!(await b().count())) await p.getByRole("tab", { name: new RegExp(`^${d.name}`) }).click();
  await b().click();
};

screen("intro-gate", async (p) => { await p.waitForTimeout(1200); }, { intro: true });
screen("menu", async (p) => { await p.waitForSelector("nav[aria-label='Main menu']"); await p.waitForTimeout(300); });
screen("menu-fresh", async (p) => { await p.waitForSelector("nav[aria-label='Main menu']"); await p.waitForTimeout(300); }, { save: null });
screen("new-game", async (p) => { await btn(p, /^New Game$/).click(); await p.getByRole("dialog").waitFor(); await p.waitForTimeout(300); });
screen("map", async (p, audit) => {
  await btn(p, /^City Map$/).click(); await p.getByRole("tab").first().waitFor();
  const n = await p.getByRole("tab").count();
  for (let i = 0; i < n; i++) { await p.getByRole("tab").nth(i).click(); await p.waitForTimeout(250); await audit(`tab${i + 1}`); }
});
for (const m of data.missions) {
  screen(`${m.id}-briefing`, async (p) => { await toMission(p, m); await btn(p, /Begin mission/).waitFor(); await openAll(p); });
  screen(`${m.id}-play`, async (p, audit) => {
    await toMission(p, m); await btn(p, /Begin mission/).click(); await p.waitForTimeout(400); await openAll(p);
    await audit("start");
    let first = true;
    await drivers[m.kind](p, m, { afterExecute: async () => { if (first) { first = false; await openAll(p); await audit("executed"); } } });
    await p.locator(".result-banner").waitFor({ timeout: 8000 }).catch(() => {});
    await p.waitForTimeout(2200); // star / XP entrance animations of the result screen
    await openAll(p);
  });
}
screen("codex", async (p, audit) => {
  await btn(p, "Quantum Codex").click(); await p.getByRole("tab").first().waitFor();
  const n = await p.getByRole("tab").count();
  for (let i = 0; i < n; i++) { await p.getByRole("tab").nth(i).click(); await p.waitForTimeout(800); await openAll(p); await audit(`tab${i + 1}`); }
});
for (const [name, label] of [["settings", "Settings"], ["credits", "Credits"], ["sandbox", "Scientific Sandbox"], ["circuit-lab", /^Circuit Lab/], ["challenge", /^Challenge Mode/], ["share", "Share Game"]])
  screen(name, async (p) => { await btn(p, label).click(); await p.waitForTimeout(700); await openAll(p); });
screen("quick-demo", async (p) => { await btn(p, /^Quick Demo/).click(); await p.getByRole("heading", { name: "Quick Demo", level: 2 }).waitFor(); await openAll(p); });
screen("qphone", async (p, audit) => {
  await btn(p, "Open Q-PHONE").click(); await p.locator(".qphone").waitFor(); await p.waitForTimeout(400); await audit("home");
  const labels = (await p.getByRole("group", { name: "Apps" }).getByRole("button").allInnerTexts()).map((l) => l.trim());
  for (const l of labels) {
    if (/map|codex/i.test(l)) continue;
    await p.getByRole("group", { name: "Apps" }).getByRole("button", { name: l }).click(); await p.waitForTimeout(300);
    await audit(l.toLowerCase().replace(/\W+/g, "-"));
    await btn(p, "← Apps").click();
  }
});
screen("map-large-text", async (p) => { await btn(p, /^City Map$/).click(); await p.getByRole("tab").first().waitFor(); await p.waitForTimeout(300); }, { settings: { text: "large" } });

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await browsers.launch();
  const report = { generated: new Date().toISOString(), base: BASE, widths: WIDTHS, screens: 0, problems: 0, results: [], errors: [] };
  const runWidth = async (w) => {
    for (const s of SCREENS) {
      if (ONLY && !ONLY.test(s.name)) continue;
      const ctx = await browser.newContext({ viewport: { width: w, height: HEIGHT(w) }, hasTouch: w <= 768 });
      const page = await ctx.newPage();
      const issues = []; attachIssues(page, issues);
      const save = "save" in s ? s.save : SAVE;
      await page.addInitScript(([intro, sv, st]) => {
        try {
          if (!intro) sessionStorage.setItem("qta6.intro.seen", "1");
          if (sv) localStorage.setItem("qta6.save", sv);
          const prev = JSON.parse(localStorage.getItem("qta6.settings") || "{}");
          localStorage.setItem("qta6.settings", JSON.stringify({ ...prev, muted: true, ...st }));
        } catch { /* storage blocked */ }
      }, [!!s.intro, save, s.settings || {}]);
      const audit = async (state) => {
        const name = state ? `${s.name}-${state}` : s.name;
        const problems = await page.evaluate(probe);
        const shot = path.join(OUT, `${name}_${w}.png`);
        await page.screenshot({ path: shot, fullPage: true }).catch(() => {});
        report.results.push({ screen: name, width: w, screenshot: path.relative(path.resolve(__dirname, "../.."), shot).replace(/\\/g, "/"), problems });
        report.problems += problems.length; report.screens++;
      };
      try {
        if (s.intro) await page.goto(BASE); else await gotoApp(page, BASE);
        await s.run(page, audit);
        await audit("");
      } catch (e) { report.errors.push({ screen: s.name, width: w, error: String(e).split("\n")[0].slice(0, 200) }); await page.screenshot({ path: path.join(OUT, `ERROR_${s.name}_${w}.png`) }).catch(() => {}); }
      if (issues.length) report.errors.push({ screen: s.name, width: w, console: issues.slice(0, 3) });
      await ctx.close();
    }
  };
  await Promise.all(WIDTHS.map(runWidth));
  await browser.close();
  report.results.sort((a, b) => a.screen.localeCompare(b.screen) || a.width - b.width);
  fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify(report, null, 1));
  const bad = report.results.filter((r) => r.problems.length);
  console.log(JSON.stringify({ screens: report.screens, withProblems: bad.length, problems: report.problems, errors: report.errors }, null, 1));
  for (const r of bad) console.log(`${r.screen} @${r.width}: ${r.problems.length}  ` + r.problems.slice(0, 6).map((p) => `${p.kind}[${p.sel}|${p.text}]`).join("; "));
  process.exit(report.problems || report.errors.length ? 1 : 0);
})();
