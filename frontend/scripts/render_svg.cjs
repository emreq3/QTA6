// Rasterises SVG files to PNG (Playwright's Chromium) so that they can be inspected or decoded: node scripts/render_svg.cjs <outDir> <a.svg> [b.svg ...]
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
(async () => {
  const [outDir, ...files] = process.argv.slice(2);
  if (!outDir || files.length === 0) { console.error("usage: node scripts/render_svg.cjs <outDir> <file.svg> ..."); process.exit(2); }
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  for (const f of files) {
    const svg = fs.readFileSync(f, "utf8");
    await page.setContent(`<!doctype html><body style="margin:0;background:#fff">${svg}</body>`);
    const el = await page.locator("svg").first();
    await el.screenshot({ path: path.join(outDir, path.basename(f).replace(/\.svg$/i, ".png")) });
  }
  await browser.close();
})();
