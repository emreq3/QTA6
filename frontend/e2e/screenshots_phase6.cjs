// Screenshots of the Phase VI screens of the production build (LOCAL build): the panorama menu, the New Game dialog, the circuit puzzles A5 and A7, Q-PHONE and Challenge Mode.
// Usage: node e2e/screenshots_phase6.cjs [baseUrl] [outDir]
const browsers = require("./browsers.cjs");
const fs = require("fs");

(async () => {
  const base = process.argv[2] || "http://127.0.0.1:4180/", out = process.argv[3] || "/tmp/qta6-shots-phase6";
  fs.mkdirSync(out, { recursive: true });
  const browser = await browsers.launch();
  const mkSave = (ids) => JSON.stringify({ schema: "qta6.save/2", failures: {}, difficulty: "beginner", tutorial_done: true, completed: Object.fromEntries(ids.map((id) => [id, { best_score: 85, attempts: 1, axes: 7 }])) });
  const mk = async (save, w = 1440, h = 900) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 }); const p = await ctx.newPage();
    await p.addInitScript(([s]) => { sessionStorage.setItem("qta6.intro.seen", "1"); if (s) localStorage.setItem("qta6.save", s); }, [save]);
    await p.goto(base); await p.waitForTimeout(1500); return p;
  };
  const place = async (p, ops) => { let col = 0; for (const op of ops) { await p.getByRole("button", { name: op[0], exact: true }).click(); await p.getByLabel(`qubit ${op[0] === "CNOT" ? op[2] : op[1]}, step ${col + 1}: empty`).click(); col++; } };
  let p = await mk(mkSave(["A1", "A2", "A3", "A4", "D1", "D2"]));
  await p.screenshot({ path: `${out}/34_menu_panorama.png` });
  await p.getByRole("button", { name: /^New Game$/ }).click(); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/35_new_game.png` }); await p.context().close();
  p = await mk(mkSave(["A1", "A2", "A3"]));
  await p.getByRole("button", { name: /^City Map$/ }).click(); await p.locator('button[data-mission="A5"]').first().click(); await p.getByRole("button", { name: /Begin mission/ }).click(); await p.waitForTimeout(500);
  await place(p, [["H", 0], ["Y", 0]]); await p.getByRole("button", { name: /^Run$/ }).click(); await p.waitForTimeout(900); await p.screenshot({ path: `${out}/36_puzzle_a5.png` });
  await p.context().close();
  p = await mk(mkSave(["A1", "A2", "A3"]));
  await p.getByRole("button", { name: /^City Map$/ }).click(); await p.locator('button[data-mission="A7"]').first().click(); await p.getByRole("button", { name: /Begin mission/ }).click(); await p.waitForTimeout(500);
  await place(p, [["H", 0], ["CNOT", 0, 1]]); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/37_puzzle_a7.png` }); await p.context().close();
  p = await mk(mkSave(["A1", "A2", "A3", "A4", "D1"]));
  await p.getByRole("button", { name: "Open Q-PHONE" }).click(); await p.waitForTimeout(300); await p.getByRole("button", { name: /Messages/ }).click(); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/38_q_phone.png` }); await p.context().close();
  p = await mk(mkSave(["A1", "A2"]));
  await p.getByRole("button", { name: /Challenge Mode/ }).click(); await p.waitForTimeout(700); await p.screenshot({ path: `${out}/39_challenge_mode.png` });
  await browser.close();
})();
