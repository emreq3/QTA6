// Automated accessibility scan (axe-core, WCAG 2.0/2.1/2.2 A and AA tags) of every major screen in real Chromium.
// An automated scan finds only part of the possible problems and does NOT establish WCAG conformance.
// Usage: node e2e/a11y.cjs [baseUrl] [outJson]
const browsers = require("./browsers.cjs");
const fs = require("fs");
const path = require("path");
const { loadCampaign } = require("./drivers.cjs");
const { gotoApp, blankPageRetries } = require("./common.cjs"); // bounded, recorded retry for the rare WebKit "internal error" on navigation (see common.cjs)

(async () => {
  const base = process.argv[2] || "http://127.0.0.1:4173/";
  const outJson = process.argv[3] || "../results/e2e/axe_audit.json";
  const data = loadCampaign();
  const M = (id) => data.missions.find((m) => m.id === id);
  const ids = data.missions.filter((m) => m.role !== "side_operation").map((m) => m.id); // story missions in source unlock order (side operations are optional)
  const save = { schema: "qta6.save/2", failures: {}, difficulty: "beginner", tutorial_done: true, completed: Object.fromEntries(ids.filter((id) => id !== "N1").map((id) => [id, { best_score: 70, attempts: 1 }])) };
  const axeSrc = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
  const browser = await browsers.launch();
  const report = [];
  for (const [w, h] of [[1280, 720], [390, 844]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } });
    const page = await ctx.newPage();
    await page.addInitScript(([s]) => { sessionStorage.setItem("qta6.intro.seen", "1"); localStorage.setItem("qta6.save", JSON.stringify(s)); }, [save]);
    const scan = async (name) => {
      await page.waitForTimeout(450); // let the screen's fade-in finish: axe measures colour contrast, and a half-transparent frame gives false results
      await page.evaluate(axeSrc);
      const res = await page.evaluate(async () => {
        const r = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] } });
        return { violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length, sample: v.nodes.slice(0, 2).map((n) => n.target.join(" ")) })), passes: r.passes.length, incomplete: r.incomplete.map((v) => ({ id: v.id, nodes: v.nodes.length })) };
      });
      report.push({ viewport: `${w}x${h}`, screen: name, ...res });
    };
    const pick = async (id) => {
      const btn = () => page.locator(`button[data-mission="${id}"]:visible`).first();
      if (!(await btn().count())) { const dn = data.districts.find((d) => d.id === M(id).district).name; await page.getByRole("tab", { name: new RegExp(`^${dn}`) }).click(); }
      await btn().click();
    };
    const go = async (id) => { await gotoApp(page, base); await page.getByRole("button", { name: /^City Map$/ }).click(); await pick(id); await page.getByRole("button", { name: /Begin mission/ }).click(); };
    const c2 = await browser.newContext({ viewport: { width: w, height: h } }); const p2 = await c2.newPage(); await gotoApp(p2, base);
    await p2.evaluate(axeSrc); const g = await p2.evaluate(async () => { const r = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] } }); return { violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length })), passes: r.passes.length, incomplete: [] }; });
    report.push({ viewport: `${w}x${h}`, screen: "intro gate", ...g }); await c2.close();
    await gotoApp(page, base); await page.waitForSelector("nav[aria-label='Main menu']"); await scan("main menu");
    await page.getByRole("button", { name: /^City Map$/ }).click(); await scan("city map");
    await pick("D1"); await scan("briefing");
    await page.getByRole("button", { name: /Begin mission/ }).click(); await scan("detection");
    await page.getByLabel("toggle sentinel on qubit 0").click(); await page.getByRole("button", { name: /^Execute$/ }).click(); await page.waitForTimeout(300); await scan("detection (after run)");
    await page.getByRole("button", { name: /^(Complete mission|End attempt)$/ }).click(); await scan("result");
    await go("M3"); await page.locator("#ctl-scales").selectOption("1,3,5"); await page.getByRole("button", { name: /^Execute$/ }).click(); await scan("mitigation");
    await go("C3"); await scan("surface code");
    await go("C7"); await scan("surface code (phenomenological)");
    await go("O3"); await scan("optimization");
    await go("N1"); await scan("N1 stage 1");
    for (const [name, label] of [["codex", "Quantum Codex"], ["settings", "Settings"], ["credits", "Credits"], ["sandbox", "Scientific Sandbox"], ["challenge", "Challenge Mode"], ["share", "Share Game"]]) { await gotoApp(page, base); await page.getByRole("button", { name: label, exact: true }).click(); await page.waitForTimeout(100);
      const y = await page.evaluate(() => window.scrollY); // a new screen must start at the top (it used to inherit the menu's scroll position and hide its tabs under the sticky bar)
      await scan(name);
      if (y !== 0) report.push({ viewport: `${w}x${h}`, screen: `${name} (scroll position not reset)`, violations: [{ id: "scroll-reset", impact: "serious", help: "a new screen must start at the top", nodes: 1, sample: [`scrollY=${y}`] }], passes: 0, incomplete: [] }); }
    await go("A5"); await scan("circuit puzzle (A5)");
    // the six Phase VI missions built on the scientific engine: briefing-level workspaces and, after a run, their result panels
    await go("O5"); await page.getByLabel("toggle sentinel on qubit 2").click(); await scan("hardware shortage (O5)");
    await page.getByRole("button", { name: /^Execute$/ }).click(); await page.waitForTimeout(300); await scan("hardware shortage (O5, after run)");
    await go("O7"); await scan("efficient factory (O7)");
    await go("D7"); await scan("alarm triage (D7)");
    for (const [i, c] of M("D7").ui.candidates.entries()) await page.getByRole("radiogroup", { name: `Label for suspect ${i + 1}` }).getByRole("radio", { name: /^Phantom/ }).check();
    await page.getByRole("button", { name: /Submit triage/ }).click(); await page.waitForTimeout(300); await scan("alarm triage (D7, after submit)");
    await go("D12"); await scan("three grids (D12)");
    for (const [i, s] of M("D12").ui.systems.entries()) await page.locator(`#opt-${s.id}`).selectOption(M("D12").reference.winning_keys[0].split("#")[i]);
    await page.getByRole("button", { name: /Execute plan/ }).click(); await page.waitForTimeout(300); await scan("three grids (D12, after run)");
    await go("M11"); await scan("measurement days (M11)");
    await page.getByRole("button", { name: /Execute plan/ }).click(); await page.waitForTimeout(300); await scan("measurement days (M11, after run)");
    await go("M12"); await scan("island stations (M12)");
    await page.getByRole("button", { name: /Execute plan/ }).click(); await page.waitForTimeout(300); await scan("island stations (M12, after run)");
    await gotoApp(page, base); await page.getByRole("button", { name: "Open Q-PHONE" }).click(); await scan("Q-PHONE");
    await page.getByRole("button", { name: /Contacts/ }).click(); await scan("Q-PHONE contacts");
    await gotoApp(page, base); await page.getByRole("button", { name: /^New Game$/ }).click(); await scan("New Game dialog");
    await gotoApp(page, base); await page.getByRole("button", { name: /^Quick Demo/ }).click(); await page.getByRole("heading", { name: "Quick Demo", level: 2 }).waitFor(); await scan("quick demo hub");
    await ctx.close();
  }
  fs.mkdirSync(path.dirname(outJson), { recursive: true });
  fs.writeFileSync(outJson, JSON.stringify({ generated: new Date().toISOString(), tool: "axe-core " + require("axe-core/package.json").version, blankPageRetries, report }, null, 1));
  const agg = {};
  for (const r of report) for (const v of r.violations) { const k = `${v.impact}:${v.id}`; agg[k] = agg[k] || { help: v.help, screens: new Set(), nodes: 0 }; agg[k].screens.add(`${r.viewport} ${r.screen}`); agg[k].nodes += v.nodes; }
  console.log(`scanned ${report.length} screens; distinct violated rules: ${Object.keys(agg).length}`);
  for (const [k, v] of Object.entries(agg)) console.log(k, "-", v.help, `(${v.nodes} nodes on ${v.screens.size} screens, e.g. ${[...v.screens][0]})`);
  await browser.close();
})();
