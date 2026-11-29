// Unified intro: immediate skip, save integrity, original artwork, quarter progress and automatic hand-off.
const fs = require("fs"),
  path = require("path"),
  browsers = require("./browsers.cjs");
(async () => {
  const base = process.argv[2] || "http://127.0.0.1:4173/",
    out =
      process.argv[3] ||
      path.resolve(
        __dirname,
        `../../results/uiux/opening_${browsers.name}.json`,
      );
  const browser = await browsers.launch(),
    checks = {},
    issues = [],
    marks = [];
  const check = (n, v) => (checks[n] = !!v);
  try {
    for (const [name, viewport, reduced] of [
      ["desktop", { width: 1280, height: 720 }, false],
      ["phone", { width: 360, height: 800 }, true],
      ["360p", { width: 640, height: 360 }, false],
      ["1080p", { width: 1920, height: 1080 }, false],
      ["1440p", { width: 2560, height: 1440 }, false],
      ["4K", { width: 3840, height: 2160 }, false],
    ]) {
      const ctx = await browser.newContext({
          viewport,
          reducedMotion: reduced ? "reduce" : "no-preference",
        }),
        page = await ctx.newPage();
      page.on("pageerror", (e) => issues.push(String(e)));
      await page.goto(base);
      await page.locator(".opening").waitFor();
      check(
        name + " immediate skip",
        await page
          .getByRole("button", { name: "Skip Intro", exact: true })
          .isVisible(),
      );
      check(
        name + " one bar",
        (await page.getByRole("progressbar").count()) === 1,
      );
      check(
        name + " four portraits",
        (await page.locator('.poster[data-state="active"]').count()) === 4,
      );
      check(
        name + " logo",
        await page.locator(".opening-brand svg").isVisible(),
      );
      check(
        name + " no tagline",
        !(await page.locator("body").innerText()).includes(
          "quantum error detection · mitigation · correction",
        ),
      );
      check(name + " controls stay inside viewport without overlap", await page.evaluate(() => {
        const gallery = document.querySelector(".opening-gallery").getBoundingClientRect();
        const ui = document.querySelector(".opening-ui").getBoundingClientRect();
        const footer = document.querySelector(".opening-foot").getBoundingClientRect();
        return gallery.bottom <= ui.top + 1 && ui.bottom <= footer.top + 1 && footer.bottom <= innerHeight + 1 && document.documentElement.scrollWidth <= innerWidth;
      }));
      const shotDir = process.env.QTA6_UI_SHOTS || path.resolve(__dirname, "../../results/uiux/screenshots");
      fs.mkdirSync(shotDir, { recursive: true });
      const before = await page.evaluate(() =>
        localStorage.getItem("qta6.save"),
      );
      await page
        .getByRole("button", { name: "Skip Intro", exact: true })
        .click();
      await page.getByRole("navigation", { name: "Main menu" }).waitFor();
      check(
        name + " save preserved",
        (await page.evaluate(() => localStorage.getItem("qta6.save"))) ===
          before,
      );
      await page.reload();
      check(
        name + " no session replay",
        (await page.locator(".opening").count()) === 0,
      );
      const shotPage = await ctx.newPage();
      await shotPage.goto(base);
      await shotPage.locator('.opening').waitFor();
      await shotPage.screenshot({path:path.join(shotDir, `intro_${viewport.width}x${viewport.height}.png`)});
      await ctx.close();
    }
    const ctx = await browser.newContext(),
      page = await ctx.newPage();
    await page.addInitScript(() => {
      window.__marks = [];
      new MutationObserver(() => {
        const p = document.querySelector(".opening [role=progressbar]");
        if (p) {
          const n = Number(p.getAttribute("aria-valuenow"));
          if (window.__marks.at(-1) !== n) window.__marks.push(n);
        }
      }).observe(document, {
        subtree: true,
        childList: true,
        attributes: true,
      });
    });
    await page.goto(base);
    await page
      .getByRole("navigation", { name: "Main menu" })
      .waitFor({ timeout: 30000 });
    marks.push(...(await page.evaluate(() => window.__marks)));
    check("automatic menu", true);
    check(
      "quarter milestones",
      JSON.stringify(marks.filter((n) => n > 0)) ===
        JSON.stringify([25, 50, 75, 100]),
    );
    await ctx.close();
    for (const key of ["Escape", "Enter", "Space"]) {
      const ctx = await browser.newContext(),
        page = await ctx.newPage();
      await page.goto(base);
      await page.locator(".opening").waitFor();
      await page.keyboard.press(key);
      await page.getByRole("navigation", { name: "Main menu" }).waitFor();
      check("keyboard " + key, true);
      await ctx.close();
    }
  } catch (e) {
    issues.push(String(e));
  }
  const report = {
    browser: browsers.name,
    version: browser.version(),
    checks,
    marks,
    issues,
    ok: Object.values(checks).every(Boolean) && !issues.length,
  };
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
  await browser.close();
  process.exitCode = report.ok ? 0 : 1;
})();
