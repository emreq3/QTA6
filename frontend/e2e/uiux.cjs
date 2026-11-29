// All 37 missions, briefing/executed workspace/result at six resolutions, including metric containment.
const fs = require("fs"),
  path = require("path"),
  browsers = require("./browsers.cjs");
const { drivers, loadCampaign } = require("./drivers.cjs"),
  { fullSave, openMission } = require("./common.cjs");
const sizes = [
  [640, 360],
  [1280, 720],
  [1920, 1080],
  [2560, 1440],
  [3840, 2160],
  [360, 800],
];
(async () => {
  const base = process.argv[2] || "http://127.0.0.1:4173/",
    data = loadCampaign(),
    browser = await browsers.launch(),
    ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }),
    page = await ctx.newPage(),
    rows = [],
    errors = [];
  const shots = process.env.QTA6_UI_SHOTS || path.resolve(__dirname, "../../results/uiux/screenshots");
  fs.mkdirSync(shots, { recursive: true });
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.addInitScript((save) => {
    sessionStorage.setItem("qta6.intro.seen", "1");
    localStorage.setItem("qta6.save", save);
  }, fullSave(data));
  const scan = async (label) => {
    await page.evaluate(() =>
      document.querySelectorAll("details").forEach((d) => (d.open = true)),
    );
    await page.waitForFunction(
      () => !document.querySelector(".math-pending"),
      null,
      { timeout: 10000 },
    );
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await page.evaluate(
        () =>
          new Promise((r) =>
            requestAnimationFrame(() => requestAnimationFrame(r)),
          ),
      );
      const row = await page.evaluate(() => {
        const box = (e) => e.getBoundingClientRect(),
          metricProblems = [],
          labelProblems = [],
          unequal = [],
          escaped = [];
        for (const m of document.querySelectorAll(".metric")) {
          const b = box(m);
          for (const el of m.querySelectorAll(".mv,.metric-label")) {
            const c = box(el);
            if (
              c.left < b.left - 1 ||
              c.right > b.right + 1 ||
              c.top < b.top - 1 ||
              c.bottom > b.bottom + 1 ||
              el.scrollWidth > el.clientWidth + 1
            )
              metricProblems.push(el.textContent);
          }
        }
        for (const e of document.querySelectorAll(".metric-label"))
          if (
            getComputedStyle(e).position === "absolute" ||
            getComputedStyle(e).textShadow !== "none"
          )
            labelProblems.push(e.textContent);
        for (const grid of document.querySelectorAll(".metrics")) {
          const h = [...grid.children]
            .filter((e) => e.matches(".metric"))
            .map((e) => Math.round(box(e).height));
          if (h.length && Math.max(...h) - Math.min(...h) > 1) unequal.push(h);
        }
        for (const e of document.querySelectorAll(
          "button,.panel,.metric,p,h1,h2,h3",
        )) {
          const b = box(e);
          if (!b.width || !b.height) continue;
          if (b.left < -1 || b.right > innerWidth + 1) {
            let a = e.parentElement,
              ok = false;
            while (a && a !== document.body) {
              if (
                ["auto", "scroll", "hidden", "clip"].includes(
                  getComputedStyle(a).overflowX,
                )
              ) {
                ok = true;
                break;
              }
              a = a.parentElement;
            }
            if (!ok) escaped.push(e.textContent.slice(0, 80));
          }
        }
        const raw =
          (document.querySelector("main")?.innerText || "").match(
            /\$[^$\n]{1,120}\$|\\(?:frac|sqrt|ket|rho|psi|begin)\b/g,
          ) || [];
        const chartProblems = [];
        for (const svg of document.querySelectorAll('.linechart svg')) {
          const b=svg.getBoundingClientRect();
          for(const t of svg.querySelectorAll('text')) { const a=t.getBoundingClientRect(); if(a.width && (a.left<b.left-1 || a.right>b.right+1 || a.top<b.top-1 || a.bottom>b.bottom+1)) chartProblems.push(t.textContent); }
          for(const path of svg.querySelectorAll('path')) if(/NaN|Infinity/.test(path.getAttribute('d')||'')) chartProblems.push('non-finite chart path');
        }
        return {
          chartProblems,
          pageOverflow: document.documentElement.scrollWidth - innerWidth,
          metricProblems,
          labelProblems,
          unequal,
          escaped,
          raw,
        };
      });
      rows.push({ screen: label, width, height, ...row });
      if (
        (height === 720 && label.endsWith("result")) ||
        label === "A1 result" ||
        label === "menu" ||
        label === "city"
      ) {
        if (label.endsWith("result"))
          await page.locator(".metrics").first().evaluate(e => e.scrollIntoView({block:"center"}));
        await page.waitForTimeout(300);
        await page.screenshot({
          path: path.join(
            shots,
            `${browsers.name}_${label.replaceAll(" ", "_")}_${width}x${height}.png`,
          ),
        });
      }
    }
    await page.setViewportSize({ width: 1280, height: 720 });
  };
  try {
    await page.goto(base);
    await page.getByRole("navigation", { name: "Main menu" }).waitFor();
    await scan("menu");
    await page.getByRole("button", { name: /^City Map$/ }).click();
    await scan("city");
    for (const m of data.missions) {
      await page.goto(base);
      await page.getByRole("navigation", { name: "Main menu" }).waitFor();
      await openMission(page, data, m.id, { begin: false });
      await scan(m.id + " briefing");
      await page.getByRole("button", { name: /Begin mission/ }).click();
      await drivers[m.kind](page, m, {
        afterExecute: () => scan(m.id + " workspace"),
      });
      await page.locator(".result-banner").waitFor();
      await scan(m.id + " result");
      console.log("audited", m.id);
    }
  } catch (e) {
    errors.push(String(e));
  }
  const bad = rows.filter(
      (r) =>
        r.chartProblems.length || r.pageOverflow > 1 ||
        r.metricProblems.length ||
        r.labelProblems.length ||
        r.unequal.length ||
        r.escaped.length ||
        r.raw.length,
    ),
    out = {
      browser: browsers.name,
      version: browser.version(),
      sizes,
      missions: data.missions.map((m) => m.id),
      rows,
      errors,
      bad,
      ok: !bad.length && !errors.length,
    },
    f = path.resolve(
      __dirname,
      `../../results/uiux/all_missions_${browsers.name}.json`,
    );
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify(out, null, 2));
  console.log("rows", rows.length, "bad", bad.length, "errors", errors);
  await browser.close();
  process.exitCode = out.ok ? 0 : 1;
})();
