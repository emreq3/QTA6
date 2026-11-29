// Optional integration audit: start the Python API first. No responses are mocked.
// node e2e/sandbox_live.cjs http://127.0.0.1:4173/ http://127.0.0.1:8000
const fs = require('fs'), path = require('path'), browsers = require('./browsers.cjs');
(async () => {
  const base = process.argv[2] || 'http://127.0.0.1:4173/', api = process.argv[3] || 'http://127.0.0.1:8000';
  const browser = await browsers.launch(), page = await browser.newPage({ viewport: { width: 1280, height: 720 }, acceptDownloads: true });
  const errors = [], rows = [], checks = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.addInitScript(() => sessionStorage.setItem('qta6.intro.seen', '1'));
  try {
    await page.goto(base + '#/sandbox');
    await page.getByLabel('API base URL').fill(api);
    await page.getByRole('button', { name: 'Check connection', exact: true }).click();
    await page.getByText(/live computation via the Python API/).waitFor();
    await page.getByRole('tab', { name: 'correction', exact: true }).click();
    await page.getByLabel('p values', { exact: true }).fill('0.005,0.01');
    await page.getByLabel('distances', { exact: true }).fill('3,5');
    await page.getByLabel('shots per run', { exact: true }).fill('1000');
    await page.getByLabel('independent seeds', { exact: true }).fill('2');
    await page.getByRole('button', { name: 'Run sweep', exact: true }).click();
    await page.getByRole('button', { name: 'Export chart (SVG)', exact: true }).waitFor({ timeout: 120000 });
    const values = await page.getByRole('region', { name: 'Sweep results (scrollable)' }).locator('tbody tr').allTextContents();
    checks.push({ name: 'four live correction points, Wilson intervals and two seeds per point', ok: values.length === 4 && values.every(v => !/NaN|Infinity|undefined/.test(v)) });
    for (const [width, height] of [[640,360],[1280,720],[1920,1080],[2560,1440],[3840,2160],[360,800]]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(100);
      const r = await page.evaluate(() => {
        const svg = document.querySelector('.linechart svg'), box = svg?.getBoundingClientRect();
        const labels = svg && box ? [...svg.querySelectorAll('text')].filter(e => { const b = e.getBoundingClientRect(); return b.left < box.left-1 || b.right > box.right+1 || b.top < box.top-1 || b.bottom > box.bottom+1; }).map(e => e.textContent) : ['missing chart'];
        return { overflow: document.documentElement.scrollWidth-innerWidth, labels, invalidPaths: [...document.querySelectorAll('.linechart path')].filter(e => /NaN|Infinity/.test(e.getAttribute('d') || '')).length };
      });
      rows.push({ width, height, ...r });
    }
    await page.getByRole('button', { name: 'Save to the comparison list', exact: true }).click();
    checks.push({ name: 'live sweep persisted locally', ok: JSON.parse(await page.evaluate(() => localStorage.getItem('qta6.sandbox.saved'))).length === 1 });
    for (const name of ['Export CSV','Export JSON','Export chart (SVG)']) {
      const download = page.waitForEvent('download');
      await page.getByRole('button', { name, exact: true }).click();
      const d = await download, p = await d.path(), text = fs.readFileSync(p, 'utf8');
      checks.push({ name, ok: !await d.failure() && text.length > 100 && !/NaN|Infinity|undefined/.test(text) });
    }
  } catch (e) { errors.push(String(e)); }
  const ok = !errors.length && checks.length === 5 && checks.every(c => c.ok) && rows.length === 6 && rows.every(r => r.overflow <= 1 && !r.labels.length && !r.invalidPaths);
  const out = { base, api, live: true, rows, checks, errors, ok }, file = path.resolve(__dirname, '../../results/integration/sandbox.json');
  fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out)); await browser.close(); process.exitCode = ok ? 0 : 1;
})();
