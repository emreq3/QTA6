// Screenshots of the public-access screens of the production build (LOCAL build, not the live site): the city map with the derived restoration, the Share
// Game screen, the save-file panel in Settings, and a deep link opened on a phone. Usage: node e2e/screenshots_public.cjs [baseUrl] [outDir]
const browsers = require("./browsers.cjs");
const fs = require("fs");

(async () => {
  const base = process.argv[2] || "http://127.0.0.1:4180/", out = process.argv[3] || "/tmp/qta6-shots-public";
  fs.mkdirSync(out, { recursive: true });
  const browser = await browsers.launch();
  const mkSave = (done, axes = 3) => JSON.stringify({ schema: "qta6.save/2", failures: {}, difficulty: "beginner", tutorial_done: true, completed: Object.fromEntries(done.map((id) => [id, { best_score: 80, attempts: 1, axes }])) });
  const mk = async (hash, save, w = 1280, h = 900, dsf = 2) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dsf }); const p = await ctx.newPage();
    await p.addInitScript(([s]) => { sessionStorage.setItem("qta6.intro.seen", "1"); if (s) localStorage.setItem("qta6.save", s); }, [save]);
    await p.goto(base + hash); await p.waitForTimeout(1500); return p;
  };
  let p = await mk("#/city", mkSave(["A1", "A2", "A3", "A4", "D1", "D2", "D3"], 7));
  await p.waitForSelector("[data-restoration]"); await p.screenshot({ path: `${out}/30_city_restoration.png` }); await p.context().close();
  p = await mk("#/share"); await p.getByRole("heading", { name: "Share Game", exact: true }).waitFor(); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/31_share_game.png` }); await p.context().close();
  p = await mk("#/settings"); await p.getByRole("button", { name: /Download my save/ }).waitFor();
  await p.getByRole("button", { name: /Download my save/ }).scrollIntoViewIfNeeded(); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/32_save_file.png` }); await p.context().close();
  p = await mk("#/demo", null, 390, 844, 2); await p.waitForTimeout(800); await p.screenshot({ path: `${out}/33_mobile_demo_link.png` }); await p.context().close();
  await browser.close();
})();
