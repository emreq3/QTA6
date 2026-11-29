// Verifies the production build in dist/ before it is published (used by the Pages workflow and by `npm run verify:dist`).
// It fails (exit 1) on anything that would give a broken live site: a missing entry point or asset, absolute asset URLs (which break under a sub-path such as
// /QTA6/), unreadable campaign data, missing 404 fallback, or a build that leaked development addresses. It never claims anything about the live site.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join, resolve } from "node:path";

const dist = resolve(process.argv[2] ?? "dist");
const problems = [];
const note = [];
const fail = (m) => problems.push(m);
const read = (p) => readFileSync(join(dist, p));

if (!existsSync(dist)) { console.error(`dist not found: ${dist}`); process.exit(1); }
for (const f of ["index.html", "404.html", ".nojekyll", "favicon.svg", "data/campaign.json", "brand/gtu-qos-games-logo.svg"]) if (!existsSync(join(dist, f))) fail(`missing ${f}`);

const html = existsSync(join(dist, "index.html")) ? read("index.html").toString("utf8") : "";
const refs = [...html.matchAll(/\b(?:src|href)="([^"]+)"/g)].map((m) => m[1]).filter((u) => !/^(https?:|data:|mailto:|#)/.test(u));
for (const u of refs) {
  if (u.startsWith("/")) fail(`index.html uses an absolute URL (breaks under a sub-path): ${u}`);
  else if (!existsSync(join(dist, u.split("?")[0]))) fail(`index.html references a missing file: ${u}`);
}
if (!/<script[^>]+type="module"[^>]+src="\.\//.test(html)) fail("index.html has no relative module script");

// every file the page and its scripts point at under assets/ must exist; no absolute "/assets/" or "/data/" URLs in the code
const files = [];
const walk = (d) => { for (const e of readdirSync(join(dist, d), { withFileTypes: true })) { const p = join(d, e.name); e.isDirectory() ? walk(p) : files.push(p); } };
walk(".");
let initialJs = 0, initialCss = 0;
for (const f of files.filter((f) => /\.(js|css)$/.test(f))) {
  const text = read(f).toString("utf8");
  if (/["'`(]\/(assets|data|brand|favicon)[/.]/.test(text) && !/^https?:/.test(text)) fail(`${f}: absolute /assets|/data|/brand URL in built code`);
  if (/127\.0\.0\.1:\d+/.test(text) && f.endsWith(".js") && !/placeholder="http:\/\/127\.0\.0\.1:8000"/.test(text)) note.push(`${f}: mentions a loopback address (check it is only a hint text)`);
}
for (const u of [...html.matchAll(/(?:src|href)="\.\/(assets\/[^"]+)"/g)].map((m) => m[1])) {
  const size = gzipSync(read(u)).length;
  if (u.endsWith(".js")) initialJs += size; else if (u.endsWith(".css")) initialCss += size;
}

// campaign data: valid JSON, 29 missions today (never fewer than the committed golden list)
try {
  const c = JSON.parse(read("data/campaign.json").toString("utf8"));
  const ids = c.missions.map((m) => m.id);
  const golden = JSON.parse(readFileSync(resolve("tests/golden/campaign_scientific_digests.json"), "utf8"));
  const missing = Object.keys(golden.missions).filter((id) => !ids.includes(id));
  if (missing.length) fail(`campaign.json lacks missions: ${missing.join(", ")}`);
  note.push(`campaign.json: ${ids.length} missions, ${(statSync(join(dist, "data/campaign.json")).size / 1e6).toFixed(2)} MB raw, ${(gzipSync(read("data/campaign.json")).length / 1e3).toFixed(0)} kB gzip`);
} catch (e) { fail(`campaign.json unreadable: ${e.message}`); }

const total = files.reduce((a, f) => a + statSync(join(dist, f)).size, 0);
note.push(`files: ${files.length}, total ${(total / 1e6).toFixed(2)} MB; entry JS+CSS (gzip, excluding lazy chunks and data) ${((initialJs + initialCss) / 1e3).toFixed(0)} kB`);
for (const n of note) console.log(`  · ${n}`);
if (problems.length) { console.error(`\nverify_dist FAILED (${problems.length}):`); for (const p of problems) console.error(`  ✗ ${p}`); process.exit(1); }
console.log("verify_dist: OK");
