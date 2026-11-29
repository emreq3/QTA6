// Capture the current production game through real UI interactions. The showcase save only unlocks screens in this isolated browser.
// Usage: node e2e/record_teaser.cjs <preview-url> <output-directory>
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const { loadData, fullSave, openMission } = require('./common.cjs');
const { drivers } = require('./drivers.cjs');
(async () => {
  const base = process.argv[2] || 'http://127.0.0.1:4173/';
  const out = path.resolve(process.argv[3] || '/tmp/qta6-teaser'); fs.mkdirSync(out, { recursive: true });
  const data = loadData(), scenes = [], errors = [];
  const browser = await chromium.launch({ slowMo: 100 });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: out, size: { width: 1280, height: 720 } } });
  const page = await ctx.newPage(), started = Date.now(), stamp = () => (Date.now()-started)/1000;
  page.on('pageerror', e => errors.push(String(e)));
  const scene = async (name, caption, seconds, action) => {
    await page.waitForTimeout(250);
    const start = stamp();
    if (action) await action();
    await page.waitForTimeout(seconds*1000);
    scenes.push({ name, caption, start, end: stamp() }); console.log(name, stamp());
  };
  const menu = async () => { await page.goto(base); await page.getByRole('navigation', { name: 'Main menu' }).waitFor(); };
  try {
    await page.goto(base);
    await page.getByRole('dialog', { name: /Opening sequence/ }).waitFor();
    const start = 0;
    await page.getByRole('navigation', { name: 'Main menu' }).waitFor({ timeout: 30000 });
    scenes.push({ name: 'intro', caption: 'GTU QOS GAMES — QTA6: Quantum City', start, end: stamp() });
    await scene('menu', 'Restore a city through quantum physics.', 3);
    await page.evaluate(s => localStorage.setItem('qta6.save', s), fullSave(data));
    await menu(); await page.getByRole('button', { name: 'City Map', exact: true }).click();
    await scene('city', '6 districts · 45 missions · 8 optional operations', 4);
    await page.getByRole('button', { name: 'Open Q-PHONE', exact: true }).click();
    await scene('phone', 'Q-PHONE: your story, contacts and research log', 3);
    await page.getByRole('button', { name: 'Close Q-PHONE', exact: true }).click();
    await menu(); await openMission(page, data, 'A8');
    const m = data.missions.find(m => m.id === 'A8');
    await scene('workshop', 'Circuit Workshop: build and run your quantum circuit.', 1, async () => {
      await drivers[m.kind](page, m, { afterExecute: () => page.waitForTimeout(400) });
    });
    await page.locator('.result-banner').waitFor();
    await scene('result', 'Track your goals, results and resource efficiency.', 3);
    await menu(); await openMission(page, data, 'C11');
    await scene('science', 'Explore correlations. Compare quantum decoders.', 4);
    await menu(); await openMission(page, data, 'D1');
    await page.locator('details').evaluateAll(es => es.forEach(e => e.open = true));
    const lab = page.locator('.fault-lab'); await lab.scrollIntoViewIfNeeded();
    await lab.locator('select').first().selectOption('X');
    await scene('fault', 'Fault Lab: follow an error through the circuit.', 3, async () => {
      await lab.getByRole('button', { name: 'Jump to readout' }).click();
    });
    await menu(); await page.getByRole('button', { name: 'Crisis Mode', exact: true }).click();
    await scene('crisis', 'Crisis Mode: manage a shared budget as noise drifts.', 5);
    await menu(); await page.getByRole('button', { name: 'Quantum Codex', exact: true }).click();
    await page.locator('.katex').first().waitFor();
    await scene('math', 'Scientific concepts. Clear assumptions. Real mathematics.', 3);
    await menu();
    await scene('play', 'Play in your browser: emreq3.github.io/QTA6/', 4);
  } catch (e) { errors.push(String(e)); }
  const video = page.video(); await ctx.close();
  const recording = await video.path();
  const report = { source: 'current local production build', sourceCommit: require('child_process').execFileSync('git', ['rev-parse','HEAD'], { encoding:'utf8' }).trim(), missions: data.missions.length, viewport: [1280,720], scripted: true, seededShowcaseSave: true, originalIntroUnchanged: true, recording, scenes, errors };
  fs.writeFileSync(path.join(out,'capture.json'), JSON.stringify(report,null,2));
  await browser.close(); console.log(JSON.stringify(report));
  process.exitCode = errors.length ? 1 : 0;
})();
