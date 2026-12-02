import { readFile, writeFile, mkdir, rm } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import vm from "node:vm";
import { C, M, card, iconBox, chevron } from "./neon.mjs";
import { Typesetter, esc, clean, width, wrap } from "./type.mjs";

const root = process.env.PROFILE_DIR ? pathToFileURL(process.env.PROFILE_DIR.replace(/\/?$/, "/")) : new URL("../", import.meta.url);
const config = JSON.parse(await readFile(new URL("profile.config.json", root), "utf8"));
const data = JSON.parse(await readFile(new URL("data.json", root), "utf8"));
const OWNER = config.owner;
const W = 840;

const f1 = n => +n.toFixed(1);
const toJst = iso => new Date(new Date(iso).getTime() + 9 * 3600e3);
const ymd = iso => toJst(iso).toISOString().slice(0, 10);
const hm = iso => toJst(iso).toISOString().slice(11, 16);
const now = data.generatedAt;
const daysAgo = iso => (new Date(now) - new Date(iso)) / 86400e3;
const sumBy = (arr, fn) => arr.reduce((a, x) => a + fn(x), 0);

function loadPortal(html) {
  const start = html.indexOf("const groups");
  const end = html.indexOf("// ===== 表示テーマ");
  if (start < 0 || end < 0) throw new Error("入口ページの tools 配列が見つかりません");
  const ctx = vm.createContext({ Math });
  vm.runInContext(html.slice(start, end) + "\n;globalThis.__out = { groups, tools, figs };", ctx, { timeout: 2000 });
  return ctx.__out;
}
const { tools } = loadPortal(data.portalHtml);
const portalLead = ((data.portalHtml.match(/<p class="lead">([^<]+)<\/p>/) || [])[1] || "").trim();
const repoOf = t => t.repo.replace(/\/+$/, "").split("/").pop();
const toolByRepo = Object.fromEntries(tools.map(t => [repoOf(t).toLowerCase(), t]));
const nameOfRepo = r => r.toLowerCase() === `${OWNER}.github.io`.toLowerCase() ? "QC Workbench" : (toolByRepo[r.toLowerCase()]?.name || r);
const repoByName = Object.fromEntries(data.repos.map(r => [r.name.toLowerCase(), r]));

const exclude = new Set([`${OWNER}.github.io`, ...(config.recentExclude || [])].map(s => s.toLowerCase()));
const works = data.repos
  .filter(r => r.createdAt && !r.archived && !exclude.has(r.name.toLowerCase()))
  .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  .slice(0, config.recentCount)
  .map(r => {
    const portal = toolByRepo[r.name.toLowerCase()];
    return {
      ...(portal ? { name: portal.name, desc: portal.desc, open: portal.open, lang: "QC" } : { name: r.name, desc: r.description || "", open: r.url, lang: r.language || "" }),
      key: r.name.toLowerCase(),
      date: ymd(r.createdAt)
    };
  });

const mine = data.commits.slice().sort((a, b) => b.date.localeCompare(a.date));
const in7 = mine.filter(c => daysAgo(c.date) <= 7);
const firstMonth = mine.length ? ymd(mine[mine.length - 1].date).slice(0, 7) : "";
const repoCount = new Set(mine.map(c => c.repo)).size;
const langTotals = {};
for (const ls of Object.values(data.languages)) for (const [k, v] of Object.entries(ls)) langTotals[k] = (langTotals[k] || 0) + v;
const langAll = sumBy(Object.values(langTotals), v => v) || 1;
let langs = Object.entries(langTotals).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ name: k, share: v / langAll }));
if (langs.length > 5) langs = [...langs.slice(0, 4), { name: "Other", share: sumBy(langs.slice(4), l => l.share) }];
const today = ymd(now);
const dayIndex = d => Math.round((new Date(today + "T00:00:00Z") - new Date(d + "T00:00:00Z")) / 86400e3);
const WEEKS = 12;
const weeks = [...Array(WEEKS)].map((_, i) => {
  const back = (WEEKS - 1 - i) * 7;
  return mine.filter(c => { const k = dayIndex(ymd(c.date)); return k >= back && k <= back + 6; }).length;
});
const inWeeks = sumBy(weeks, n => n);

function historyRows() {
  const seen = new Set(), rows = [];
  for (const c of mine) {
    if (seen.has(c.repo)) continue;
    seen.add(c.repo);
    rows.push({ date: ymd(c.date), message: c.message, repo: c.repo });
    if (rows.length >= config.historyRows) break;
  }
  return rows;
}

const LANG_COLOR = { JavaScript: C.yellow, TypeScript: C.cyan, HTML: C.magenta, CSS: C.violet, Kotlin: C.violet, Python: C.cyan, QC: C.cyan };
const ABBR = { Kotlin: "Kt", JavaScript: "Js", TypeScript: "Ts", Python: "Py", HTML: "Ht", CSS: "Cs", Shell: "Sh", Java: "Jv", "C#": "C#", PowerShell: "Ps", Go: "Go", Rust: "Rs", Batchfile: "Ba", QC: "QC" };
const langColor = l => LANG_COLOR[l] || C.green;
const SERIES = [C.cyan, C.magenta, C.yellow, C.violet, C.green];

function svg(Wd, H, label, opts, build, narrowPx = 600) {
  const ts = new Typesetter();
  const c = card(Wd, H, opts);
  const p = build(ts);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Wd}" height="${H}" viewBox="0 0 ${Wd} ${H}" role="img" aria-label="${esc(label)}">
<defs>${c.defs}${p.defs || ""}${ts.defs()}</defs>
<style>${c.css}${p.css || ""}
.n{display:none}
@media (max-width: ${narrowPx}px){.w{display:none}.n{display:inline}}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}
</style>
${c.back}
${p.body}
${c.front}
</svg>`;
}

const ENTER = `.in{animation:in .6s cubic-bezier(.05,.7,.1,1) both}@keyframes in{from{transform:translateY(8px)}}`;

function hero() {
  const H = 300, size = 112, x = 34, y1 = 150, y2 = 252;
  const layers = (id, cols) => cols.map((c, i) => `<use href="#${id}" x="${i + 1}" y="${i + 1}" fill="${c}"/>`).join("");
  return svg(W, H, OWNER, { surface: false, glow: 1.5, orbs: true }, ts => {
    const a = ts.text(OWNER.slice(0, 4), { style: "display", size, x, y: y1, track: -.04, fill: "#fff", id: "l1" });
    const b = ts.text(OWNER.slice(4), { style: "display", size, x, y: y2, track: -.04, fill: C.cyan, id: "l2" });
    return {
      css: `.rise{animation:rise .9s cubic-bezier(.05,.7,.1,1) both}.rise2{animation-delay:.12s}@keyframes rise{from{transform:translateY(${size + 10}px)}}`,
      defs: `<clipPath id="k1"><rect x="0" y="${y1 - size}" width="${W}" height="${size + 18}"/></clipPath><clipPath id="k2"><rect x="0" y="${y2 - size}" width="${W}" height="${size + 18}"/></clipPath>
<g id="g1">${a.replace(/ fill="#fff"/, "").replace(' id="l1"', "")}</g><g id="g2">${b.replace(` fill="${C.cyan}"`, "").replace(' id="l2"', "")}</g>`,
      body: `<g clip-path="url(#k1)"><g class="rise">${layers("g1", ["#2a1f5c", "#241a52", "#1e1647", "#18123c", "#130e32", "#0e0a28"])}<use href="#g1" fill="#fff"/></g></g>
<g clip-path="url(#k2)"><g class="rise rise2">${layers("g2", ["#1b8f99", "#187f88", "#156f77", "#125f66", "#0f4f55", "#0c3f44"])}<use href="#g2" fill="${C.cyan}"/></g></g>
<g data-text="${esc(OWNER)}"/>`
    };
  });
}

function row(Wd, H, { title, sub, meta, color, glyph, label }, narrowPx) {
  return svg(Wd, H, label, {}, ts => {
    const ix = M + 18, s = 48, iy = H / 2 - s / 2, tx = ix + s + 18, right = Wd - M - 40;
    const metaW = meta ? width(meta, "text", 12) + 16 : 0;
    const subLines = sub ? wrap(sub, "text", 14, right - tx, H > 110 ? 2 : 1) : [];
    const ty = subLines.length > 1 ? H / 2 - 12 : subLines.length ? H / 2 - 2 : H / 2 + 6;
    return {
      css: ENTER,
      body: `<g class="in">${iconBox(ix, iy, s, color)}
${ts.text(glyph, { style: "display", size: glyph.length > 2 ? 13 : 17, x: ix + s / 2, y: H / 2 + 6.5, anchor: "middle", fill: "#fff" })}
<g class="w">${ts.text(title, { style: "bold", size: 18, x: tx, y: ty, fill: C.text, max: right - tx - metaW })}
${subLines.map((l, i) => ts.text(l, { style: "text", size: 14, x: tx, y: ty + 22 + i * 20, fill: C.muted })).join("")}
${meta ? ts.text(meta, { style: "text", size: 12, x: right, y: ty, anchor: "end", fill: C.muted }) : ""}</g>
<g class="n">${ts.text(title, { style: "bold", size: Wd > 600 ? 34 : 30, x: tx, y: H / 2 + 11, fill: C.text, max: (Wd - tx - 24) * .95 })}</g>
${chevron(Wd - M - 18, H / 2, color)}</g>`
    };
  }, narrowPx);
}

function heading(title, note, color) {
  const H = 64;
  return svg(W, H, title, { glow: .7 }, ts => ({
    body: `<rect x="${M + 20}" y="${H / 2 - 1}" width="22" height="2" fill="${color}"/>
<g class="w">${ts.text(title, { style: "head", size: 16, x: M + 52, y: H / 2 + 6, fill: C.muted })}${ts.text(note, { style: "text", size: 12, x: W - M - 20, y: H / 2 + 5, anchor: "end", fill: C.muted })}</g>
<g class="n">${ts.text(title, { style: "head", size: 30, x: M + 52, y: H / 2 + 11, fill: C.text })}</g>`
  }));
}

function area(ts, x, y, w, h) {
  const top = Math.max(...weeks, 1) * 1.1;
  const px = i => x + w * i / (weeks.length - 1);
  const py = a => y + h - h * a / top;
  const P = weeks.map((a, i) => [px(i), py(a)]);
  const base = py(0);
  let d = `M${f1(P[0][0])} ${f1(P[0][1])}`;
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, Math.min(base, p1[1] + (p2[1] - p0[1]) / 6)];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, Math.min(base, p2[1] - (p3[1] - p1[1]) / 6)];
    d += `C${f1(c1[0])} ${f1(c1[1])} ${f1(c2[0])} ${f1(c2[1])} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  const last = P[P.length - 1];
  return {
    defs: `<linearGradient id="al" x1="0" x2="1"><stop offset="0" stop-color="${C.magenta}"/><stop offset="1" stop-color="${C.cyan}"/></linearGradient>
<linearGradient id="af" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.magenta}" stop-opacity=".35"/><stop offset="1" stop-color="${C.magenta}" stop-opacity="0"/></linearGradient>
<clipPath id="aw"><rect class="wipe" x="${x - 6}" y="${y - 10}" width="${w + 12}" height="${h + 16}"/></clipPath>`,
    css: `.wipe{transform-box:fill-box;transform-origin:0 50%;animation:wipe 1.4s cubic-bezier(.2,0,0,1) .3s both}@keyframes wipe{from{transform:scaleX(0)}}
.ping{animation:ping 2.4s cubic-bezier(.2,0,0,1) 1.6s infinite}@keyframes ping{from{transform:scale(1);opacity:.9}to{transform:scale(3.2);opacity:0}}`,
    body: `<line x1="${x}" y1="${f1(base)}" x2="${x + w}" y2="${f1(base)}" stroke="${C.border}"/>
<g clip-path="url(#aw)"><path d="${d}L${f1(last[0])} ${f1(base)}L${f1(P[0][0])} ${f1(base)}Z" fill="url(#af)"/><path d="${d}" fill="none" stroke="url(#al)" stroke-width="2.4" stroke-linecap="round"/></g>
<circle class="ping" style="transform-origin:${f1(last[0])}px ${f1(last[1])}px" cx="${f1(last[0])}" cy="${f1(last[1])}" r="5" fill="none" stroke="${C.cyan}" stroke-width="1.5"/>
<circle cx="${f1(last[0])}" cy="${f1(last[1])}" r="4" fill="${C.cyan}"/>
${ts.text("12 weeks ago", { style: "text", size: 12, x, y: y + h + 20, fill: C.muted })}
${ts.text(`This week ${weeks[weeks.length - 1]}`, { style: "text", size: 12, x: x + w, y: y + h + 20, anchor: "end", fill: C.muted })}`
  };
}

function activity() {
  const H = 316;
  const k = [["Commits, 12 weeks", inWeeks, C.cyan], ["Last 7 days", in7.length, C.text], ["Tools", tools.length, C.text], ["All commits", mine.length, C.text]];
  return svg(W, H, `Activity: ${inWeeks} commits in 12 weeks, ${tools.length} tools`, {}, ts => {
    const A = area(ts, M + 24, 168, 440, 88);
    const lx = 530, bx = lx + 92, bw = W - M - 24 - 52 - bx, maxS = Math.max(...langs.map(l => l.share), .01);
    const rows = langs.map((l, j) => {
      const y = 176 + j * 24, col = l.name === "Other" ? C.muted : SERIES[j % SERIES.length];
      return `${ts.text(l.name, { style: "text", size: 13, x: lx, y, fill: C.text, max: 88 })}
<rect x="${bx}" y="${y - 8}" width="${bw}" height="6" rx="3" fill="#fff" fill-opacity=".06"/>
<rect class="hb" style="animation-delay:${(.3 + j * .08).toFixed(2)}s" x="${bx}" y="${y - 8}" width="${f1(Math.max(3, bw * l.share / maxS))}" height="6" rx="3" fill="${col}"/>
${ts.text(`${(l.share * 100).toFixed(1)}%`, { style: "text", size: 12, x: W - M - 24, y, anchor: "end", fill: C.muted })}`;
    }).join("");
    return {
      defs: A.defs,
      css: A.css + ENTER + `.hb{transform-box:fill-box;transform-origin:0 50%;animation:hb 1s cubic-bezier(.05,.7,.1,1) both}@keyframes hb{from{transform:scaleX(0)}}`,
      body: `<g class="w">
<rect x="${M + 24}" y="${M + 31}" width="22" height="2" fill="${C.cyan}"/>
${ts.text("Activity", { style: "head", size: 16, x: M + 56, y: M + 38, fill: C.muted })}
${ts.text(`${ymd(now)} ${hm(now)} JST`, { style: "text", size: 12, x: W - M - 24, y: M + 37, anchor: "end", fill: C.muted })}
${k.map(([l, v, col], i) => `<g class="in" style="animation-delay:${(.1 + i * .06).toFixed(2)}s">${ts.text(String(v), { style: "display", size: 38, x: M + 24 + i * 198, y: 114, fill: col, track: -.02 })}${ts.text(l, { style: "text", size: 13, x: M + 24 + i * 198, y: 138, fill: C.muted })}</g>`).join("")}
${A.body}
<line x1="${lx - 28}" y1="160" x2="${lx - 28}" y2="${H - 30}" stroke="${C.border}"/>
${rows}
${mine.length ? ts.text(`Since ${firstMonth}, ${repoCount} repositories`, { style: "text", size: 12, x: lx, y: H - 26, fill: C.muted }) : ""}
</g>
<g class="n">
${ts.text(String(inWeeks), { style: "display", size: 84, x: 34, y: 150, fill: C.cyan })}
${ts.text("commits, 12 weeks", { style: "text", size: 28, x: 34, y: 200, fill: C.muted })}
${ts.text(String(in7.length), { style: "display", size: 84, x: 460, y: 150, fill: C.text })}
${ts.text("last 7 days", { style: "text", size: 28, x: 460, y: 200, fill: C.muted })}
</g>`
    };
  });
}

function recently() {
  const rows = historyRows();
  const top = 70, rowH = 50;
  const H = top + Math.max(rows.length, 1) * rowH + 18;
  return svg(W, H, "Recently", {}, ts => {
    let w = "", n = "";
    rows.forEach((r, i) => {
      const y = top + i * rowH, live = r.date === today;
      w += `<g class="in" style="animation-delay:${(.05 * i).toFixed(2)}s">${ts.text(nameOfRepo(r.repo), { style: "bold", size: 15, x: M + 44, y: y + 18, fill: C.text, max: 360 })}
${ts.text(`${r.date}${live ? " · today" : ""}`, { style: "text", size: 12, x: W - M - 24, y: y + 18, anchor: "end", fill: live ? C.cyan : C.muted })}
${ts.text(r.message, { style: "text", size: 13, x: M + 44, y: y + 38, fill: C.muted, max: W - M * 2 - 44 - 24 })}</g>`;
      const ny = 64 + i * ((H - 84) / rows.length);
      n += ts.text(nameOfRepo(r.repo), { style: "bold", size: 27, x: 44, y: ny + 34, fill: C.text, max: 760 });
    });
    if (!rows.length) w += ts.text("No commits yet", { style: "text", size: 14, x: M + 44, y: top + 20, fill: C.muted });
    return {
      css: ENTER,
      body: `<circle cx="${M + 29}" cy="${M + 33}" r="4" fill="${C.cyan}"/>
<g class="w">${ts.text("Recently", { style: "bold", size: 14, x: M + 42, y: M + 38, fill: C.cyan })}</g>
<g class="n">${ts.text("Recently", { style: "bold", size: 28, x: M + 42, y: M + 46, fill: C.cyan })}</g>
<rect x="${M + 24}" y="${top - 8}" width="2" height="${H - top - 10}" fill="${C.cyan}"/>
<g class="w">${ts.text("Latest commit per repository", { style: "text", size: 12, x: W - M - 24, y: M + 37, anchor: "end", fill: C.muted })}${w}</g>
<g class="n">${n}</g>`
    };
  });
}

function pairWidths(n) {
  return [...Array(n)].map((_, i) => i < n - (n % 2) ? 412 : 840);
}
function tileWidths(n) {
  return [...Array(n)].map((_, i) => i === 0 || (i === n - 1 && (n - 1) % 2 === 1) ? 840 : 412);
}

const out = new URL("assets/", root);
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
const files = {};
const widths = tileWidths(works.length);
const links = (config.links || []).map(l => ({ ...l, key: l.label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "link" }));
const linkWidths = pairWidths(links.length);
const reposUrl = `https://github.com/${OWNER}?tab=repositories`;
const reposLabel = `${data.repos.length} public repositories`;

files["hero.svg"] = hero();
if (config.linksPage) files["links.svg"] = row(W, 84, { title: "Links", sub: config.linksPage.replace(/^https?:\/\//, "").replace(/\/$/, ""), color: C.magenta, glyph: "↗", label: `Links: ${config.linksPage}` });
links.forEach((l, i) => { files[`link-${l.key}.svg`] = row(linkWidths[i], 84, { title: l.label, sub: l.text, color: C.magenta, glyph: l.label.slice(0, 1), label: `${l.label}: ${l.text}` }, linkWidths[i] > 600 ? 600 : 260); });
files["works.svg"] = heading("Works", "Latest repositories", C.yellow);
works.forEach((tool, i) => {
  files[`tile-${tool.key}-${widths[i]}.svg`] = row(widths[i], 124, {
    title: tool.name, sub: tool.desc, meta: tool.date, color: langColor(tool.lang), glyph: tool.lang ? (ABBR[tool.lang] || tool.lang.slice(0, 2)) : "</>", label: `${tool.name}: ${tool.desc}`
  }, widths[i] > 600 ? 600 : 260);
});
files["qc.svg"] = row(W, 84, { title: "QC Workbench", sub: portalLead, meta: "kotaooka.github.io", color: C.cyan, glyph: "QC", label: `QC Workbench: ${portalLead}` });
files["repos.svg"] = row(W, 84, { title: "Repositories", sub: reposLabel, meta: `github.com/${OWNER}`, color: C.green, glyph: "{}", label: `Repositories: ${reposLabel}` });
files["activity.svg"] = activity();
files["recently.svg"] = recently();
for (const [name, s] of Object.entries(files)) await writeFile(new URL(name, out), s);

const ver = new Date(now).getTime().toString(36);
const img = (base, alt, w = "100%") => `<img src="./assets/${base}.svg?v=${ver}" width="${w}" alt="${esc(alt)}">`;
const link = (href, inner) => `<a href="${esc(href)}">${inner}</a>`;

let md = `<!-- このファイルは scripts/render.mjs が自動で作ります。直接は編集せず、profile.config.json か scripts/ を直してください -->

${img("hero", OWNER)}
${config.linksPage ? link(config.linksPage, img("links", `Links: ${config.linksPage}`)) + "\n" : ""}${links.length ? `<p>${links.map((l, i) => link(l.url, img(`link-${l.key}`, `${l.label}: ${l.text}`, linkWidths[i] > 600 ? "100%" : "50%"))).join("")}</p>\n` : ""}
<p>${img("works", "Works")}${works.map((tool, i) => link(tool.open, img(`tile-${tool.key}-${widths[i]}`, `${tool.name}: ${clean(tool.desc)}`, widths[i] > 600 ? "100%" : "50%"))).join("")}${link(config.portal, img("qc", `QC Workbench: ${portalLead}`))}${link(reposUrl, img("repos", `Repositories: ${reposLabel}`))}</p>

<p>${img("activity", "Activity")}${img("recently", "Recently")}</p>
`;
if (config.support) md += `\n<p align="right"><sub><a href="${config.support}">☕ 開発を応援する（Buy Me a Coffee）</a></sub></p>\n`;
await writeFile(new URL("README.md", root), md);
console.log(`svg ${Object.keys(files).length} / works ${works.length} / tools ${tools.length} / history ${historyRows().length}`);
