import { readFile, writeFile, mkdir, rm } from "node:fs/promises";
import vm from "node:vm";
import { VARIANTS, glass } from "./glass.mjs";

const root = new URL("../../", import.meta.url);
const config = JSON.parse(await readFile(new URL("profile.config.json", root), "utf8"));
const data = JSON.parse(await readFile(new URL("data.json", root), "utf8"));
const F_UI = `'BIZ UDPGothic','Hiragino Sans','Yu Gothic UI','Meiryo','Noto Sans CJK JP',system-ui,sans-serif`;
const F_NUM = `'IBM Plex Mono',ui-monospace,Consolas,'SFMono-Regular',monospace`;
const F_DISP = `'Segoe UI Variable Display','SF Pro Display','Inter Display','Inter','Segoe UI',${F_UI}`;
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function textWidth(s, size, mono = false) {
  let w = 0;
  for (const ch of s) {
    const c = ch.codePointAt(0);
    if (c >= 0x2e80 || (c >= 0xff00 && c <= 0xffef)) w += 1;
    else if (mono) w += 0.6;
    else if (ch === " ") w += 0.3;
    else if (/[A-Z0-9]/.test(ch)) w += 0.6;
    else w += 0.5;
  }
  return w * size;
}
function clip(s, size, max, mono = false) {
  if (textWidth(s, size, mono) <= max) return s;
  const chars = [...s];
  while (chars.length && textWidth(chars.join("") + "…", size, mono) > max) chars.pop();
  return chars.join("") + "…";
}
function wrap(s, size, max, lines) {
  const out = [];
  let cur = "";
  for (const ch of s) {
    if (textWidth(cur + ch, size) > max) {
      if (/[、。，．）」』]/.test(ch)) { cur += ch; continue; }
      out.push(cur); cur = ch;
    } else cur += ch;
  }
  if (cur) out.push(cur);
  if (out.length > lines) {
    out.length = lines;
    out[lines - 1] = clip(out[lines - 1] + "…", size, max).replace(/……$/, "…");
  }
  return out;
}
const toJst = iso => new Date(new Date(iso).getTime() + 9 * 3600e3);
const ymd = iso => toJst(iso).toISOString().slice(0, 10);
const hm = iso => toJst(iso).toISOString().slice(11, 16);
const now = data.generatedAt;
const daysAgo = iso => (new Date(now) - new Date(iso)) / 86400e3;
function loadPortal(html) {
  const start = html.indexOf("const groups");
  const end = html.indexOf("// ===== 表示テーマ");
  if (start < 0 || end < 0) throw new Error("入口ページの tools 配列が見つかりません");
  const ctx = vm.createContext({ Math });
  vm.runInContext(html.slice(start, end) + "\n;globalThis.__out = { groups, tools, figs };", ctx, { timeout: 2000 });
  return ctx.__out;
}
const { groups, tools, figs } = loadPortal(data.portalHtml);
const repoOf = t => t.repo.replace(/\/+$/, "").split("/").pop();
const toolByRepo = Object.fromEntries(tools.map(t => [repoOf(t).toLowerCase(), t]));
const nameOfRepo = r => r.toLowerCase() === `${config.owner}.github.io`.toLowerCase()
  ? "QC Workbench" : (toolByRepo[r.toLowerCase()]?.name || r);
function figSvg(key, t) {
  const f = figs[key];
  if (!f) return "";
  return f.call(figs)
    .replaceAll("var(--fig-weak)", t.figWeak)
    .replaceAll("var(--panel)", t.surface)
    .replaceAll('"var(--f-num)"', `"${F_NUM}"`);
}


const f1 = n => +n.toFixed(1);
const repoInfo = tool => data.repos.find(r => r.name.toLowerCase() === repoOf(tool).toLowerCase());
const exclude = new Set([`${config.owner}.github.io`, ...(config.recentExclude || [])].map(s => s.toLowerCase()));
const recent = data.repos
  .filter(r => r.createdAt && !r.archived && !exclude.has(r.name.toLowerCase()))
  .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  .slice(0, config.recentCount)
  .map(r => toolByRepo[r.name.toLowerCase()] || { name: r.name, desc: r.description || "（説明なし）", repo: r.url, open: r.url, std: [], fig: null, lang: r.language || "" });
const portalLead = ((data.portalHtml.match(/<p class="lead">([^<]+)<\/p>/) || [])[1] || "").trim();
const sumBy = (arr, fn) => arr.reduce((a, x) => a + fn(x), 0);
const mine = data.commits.slice().sort((a, b) => b.date.localeCompare(a.date));
const in7 = mine.filter(c => daysAgo(c.date) <= 7);
const firstMonth = mine.length ? ymd(mine[mine.length - 1].date).slice(0, 7) : "";
const langTotals = {};
for (const ls of Object.values(data.languages)) for (const [k, v] of Object.entries(ls)) langTotals[k] = (langTotals[k] || 0) + v;
const langAll = sumBy(Object.values(langTotals), v => v) || 1;
let langs = Object.entries(langTotals).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ name: k, share: v / langAll }));
if (langs.length > 4) langs = [...langs.slice(0, 4), { name: "その他", share: sumBy(langs.slice(4), l => l.share) }];
const today = ymd(now);
const dayIndex = d => Math.round((new Date(today + "T00:00:00Z") - new Date(d + "T00:00:00Z")) / 86400e3);
const WEEKS = 12;
const weeks = [...Array(WEEKS)].map((_, i) => {
  const back = (WEEKS - 1 - i) * 7;
  const n = mine.filter(c => { const k = dayIndex(ymd(c.date)); return k >= back && k <= back + 6; }).length;
  return { n, current: back === 0 };
});
const inWeeks = sumBy(weeks, w => w.n);
const repoCount = new Set(mine.map(c => c.repo)).size;
const countSec = k => tools.filter(x => x.section === k).length;
function historyRows(n) {
  const seen = new Set(), rows = [];
  for (const c of mine) {
    if (c.message === "update" || c.message === "old") continue;
    if (seen.has(c.repo)) continue;
    seen.add(c.repo);
    rows.push({ date: ymd(c.date), time: hm(c.date), message: c.message, repo: c.repo });
    if (rows.length >= n) break;
  }
  return rows;
}
const ABBR = { Kotlin: "Kt", JavaScript: "Js", TypeScript: "Ts", Python: "Py", HTML: "Ht", CSS: "Cs", Shell: "Sh", Java: "Jv", "C#": "C#", PowerShell: "Ps" };

function doc(V, mode, W, H, label, parts, narrowPx = 600) {
  const t = VARIANTS[V][mode];
  const g = glass(V, W, H, t);
  const p = parts(t, g);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
<defs>${g.defs}${p.defs || ""}</defs>
<style>${g.css}${p.css || ""}
.n{display:none}
@media (max-width:${narrowPx}px){.w{display:none}.n{display:inline}}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}
</style>
${g.back}
${p.body}
${g.front}
</svg>`;
}

function chart(t, x, y, w, h, id, fg, opts = {}) {
  const v = [0.15, -0.45, 0.55, -0.1, 0.8, -0.65, 0.3, -0.2, 0.5, -0.85, 0.05, 0.4];
  const n = opts.points || v.length;
  const vv = [...Array(n)].map((_, i) => v[i % v.length]);
  const sp = w / n, cy = y + h / 2, amp = h * 0.3;
  const pts = [...Array(n * 2 + 1)].map((_, i) => [x + i * sp + sp / 2, cy - vv[i % n] * amp]);
  const line = "M" + pts.map(p => `${f1(p[0])} ${f1(p[1])}`).join("L");
  const dots = pts.map(p => `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${opts.r || 2.8}" fill="${fg}"/>`).join("");
  const lim = (yy, dash) => `<line x1="${x}" y1="${f1(yy)}" x2="${x + w}" y2="${f1(yy)}" stroke="${fg}" stroke-opacity=".5" ${dash ? 'stroke-dasharray="5 4"' : ""}/>`;
  return {
    defs: `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${opts.rx || 10}"/></clipPath>`,
    css: `.${id}f{animation:${id}k ${opts.sec || 8}s linear infinite}@keyframes ${id}k{to{transform:translateX(${f1(-w)}px)}}`,
    body: `<g clip-path="url(#${id})">${lim(cy)}${lim(cy - amp * 1.2, 1)}${lim(cy + amp * 1.2, 1)}<g class="${id}f"><path d="${line}" fill="none" stroke="${fg}" stroke-width="${opts.sw || 2}" stroke-linejoin="round"/>${dots}</g></g>`
  };
}

function areaChart(t, x, y, w, h, id) {
  const v = weeks.map(k => k.n);
  const pad = { l: 16, r: 16, t: 64, b: 32 };
  const top = Math.max(...v, 1) * 1.08;
  const px = i => x + pad.l + (w - pad.l - pad.r) * i / (v.length - 1);
  const py = a => y + h - pad.b - (h - pad.t - pad.b) * a / top;
  const P = v.map((a, i) => [px(i), py(a)]);
  let d = `M${f1(P[0][0])} ${f1(P[0][1])}`;
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, Math.min(py(0), p1[1] + (p2[1] - p0[1]) / 6)];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, Math.min(py(0), p2[1] - (p3[1] - p1[1]) / 6)];
    d += `C${f1(c1[0])} ${f1(c1[1])} ${f1(c2[0])} ${f1(c2[1])} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  const base = py(0), last = P[P.length - 1], fg = t.mark;
  return {
    defs: `<linearGradient id="${id}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${fg}" stop-opacity=".55"/><stop offset="1" stop-color="${fg}" stop-opacity="0"/></linearGradient>
<clipPath id="${id}c"><rect class="${id}w" x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath>`,
    css: `.${id}w{transform-box:fill-box;transform-origin:0 50%;animation:${id}w 10s cubic-bezier(.2,0,0,1) infinite}
@keyframes ${id}w{0%{transform:scaleX(0)}24%,92%{transform:scaleX(1);opacity:1}100%{transform:scaleX(1);opacity:0}}
.ping{animation:ping 2.4s cubic-bezier(.2,0,0,1) 2.4s infinite}
@keyframes ping{from{transform:scale(1);opacity:.9}to{transform:scale(3.2);opacity:0}}`,
    body: `<text x="${x + 16}" y="${y + 28}" font-size="12" font-family="${F_UI}" fill="${fg}" fill-opacity=".85">週ごとのコミット</text>
<text x="${x + 16}" y="${y + 52}" font-size="18" font-family="${F_NUM}" font-weight="600" fill="${fg}">${inWeeks}<tspan font-size="12" font-family="${F_UI}" font-weight="400" fill-opacity=".8"> / 12週</tspan></text>
<g clip-path="url(#${id}c)"><path d="${d}L${f1(last[0])} ${f1(base)}L${f1(P[0][0])} ${f1(base)}Z" fill="url(#${id}a)"/><path d="${d}" fill="none" stroke="${fg}" stroke-width="2.2" stroke-linecap="round"/></g>
<circle class="ping" style="transform-origin:${f1(last[0])}px ${f1(last[1])}px" cx="${f1(last[0])}" cy="${f1(last[1])}" r="5" fill="none" stroke="${fg}" stroke-width="1.5"/>
<circle cx="${f1(last[0])}" cy="${f1(last[1])}" r="4" fill="${fg}"/>
<text x="${x + pad.l}" y="${y + h - 12}" font-size="12" font-family="${F_UI}" fill="${fg}" fill-opacity=".75">12週前</text>
<text x="${x + w - pad.r}" y="${y + h - 12}" font-size="12" font-family="${F_UI}" fill="${fg}" fill-opacity=".85" text-anchor="end">今週 ${v[v.length - 1]}</text>`
  };
}

function lens(t, x, y, w, h, rx, id) {
  return {
    defs: `<linearGradient id="${id}lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.accent}"/><stop offset="1" stop-color="${t.accent2}"/></linearGradient>
<linearGradient id="${id}lh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>`,
    under: `<rect x="${x}" y="${y + 6}" width="${w}" height="${h}" rx="${rx}" fill="${t.shadow}" fill-opacity=".22"/>
<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="url(#${id}lg)" fill-opacity=".88"/>`,
    over: `<rect x="${x}" y="${y}" width="${w}" height="${h * .55}" rx="${rx}" fill="url(#${id}lh)"/>
<rect x="${x + .6}" y="${y + .6}" width="${w - 1.2}" height="${h - 1.2}" rx="${rx}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.2"/>`
  };
}

function inset(t, x, y, w, h, rx = 12) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${t.inset}"/><rect x="${x + .5}" y="${y + .5}" width="${w - 1}" height="${h - 1}" rx="${rx}" fill="none" stroke="${t.insetLine}"/>`;
}

function glyph(t, tool, x, y, w, h, big = 1) {
  if (tool.qc) {
    const C = chart(t, x, y, w, h, `q${Math.round(x)}${Math.round(y)}`, t.accent, { sec: 8, rx: Math.min(16, h / 4), points: 10, sw: 1.8, r: 2.4 });
    return `${C.defs}<style>${C.css}</style>${C.body}`;
  }
  if (tool.fig && figs[tool.fig]) {
    const s = Math.min(w / 132, h / 88);
    return `<svg x="${f1(x + (w - 132 * s) / 2)}" y="${f1(y + (h - 88 * s) / 2)}" width="${f1(132 * s)}" height="${f1(88 * s)}" viewBox="0 0 132 88" overflow="visible"><g color="${t.accent}">${figSvg(tool.fig, t)}</g></svg>`;
  }
  const ab = ABBR[tool.lang] || (tool.lang || "re").slice(0, 2);
  const fs = Math.min(h * .52, w * .38) * big;
  return `<text x="${f1(x + w / 2)}" y="${f1(y + h / 2 + fs * .2)}" font-size="${f1(fs)}" font-weight="600" font-family="${F_NUM}" fill="${t.accent}" text-anchor="middle">${esc(ab)}</text>
<text x="${f1(x + w / 2)}" y="${f1(y + h / 2 + fs * .2 + 18)}" font-size="12" font-family="${F_NUM}" fill="${t.muted}" text-anchor="middle">${esc(tool.lang || "")}</text>`;
}

function chips(t, x, y, size = 12) {
  let cx = x, s = "";
  for (const [k, g] of Object.entries(groups)) {
    const label = `${g.title} ${countSec(k)}`;
    const w = textWidth(label, size) + 20;
    s += `<rect x="${f1(cx)}" y="${y}" width="${f1(w)}" height="${size * 2}" rx="${size}" fill="${t.accentWeak}"/><text x="${f1(cx + 10)}" y="${f1(y + size * 1.42)}" font-size="${size}" font-weight="700" fill="${t.accent}">${esc(label)}</text>`;
    cx += w + 8;
  }
  return s;
}

function bars(t, x, y, w, h, id, labels = true) {
  const max = Math.max(1, ...weeks.map(w => w.n));
  const step = w / WEEKS, bw = step * .62;
  let s = `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.accent2}"/><stop offset="1" stop-color="${t.accent}"/></linearGradient>`;
  weeks.forEach((wk, i) => {
    const bx = x + i * step + (step - bw) / 2;
    if (!wk.n) { s += `<rect x="${f1(bx)}" y="${y + h - 2}" width="${f1(bw)}" height="2" rx="1" fill="${t.line}"/>`; return; }
    const bh = Math.max(4, h * wk.n / max);
    s += `<rect class="bar" style="animation-delay:${(i * .06).toFixed(2)}s" x="${f1(bx)}" y="${f1(y + h - bh)}" width="${f1(bw)}" height="${f1(bh)}" rx="${f1(Math.min(bw / 2, 5))}" fill="url(#${id})" fill-opacity="${wk.current ? 1 : .7}"/>`;
    if (labels) s += `<text x="${f1(bx + bw / 2)}" y="${f1(y + h - bh - 6)}" font-size="10.5" font-family="${F_NUM}" fill="${wk.current ? t.accent : t.muted}" text-anchor="middle">${wk.n}</text>`;
  });
  return s;
}
const BAR_CSS = `.bar{transform-box:fill-box;transform-origin:50% 100%;animation:grow .9s cubic-bezier(.05,.7,.1,1) both}@keyframes grow{from{transform:scaleY(0)}}`;

function donut(t, cx, cy, r, sw) {
  let acc = 0, s = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${t.inset}" stroke-width="${sw}"/>`;
  langs.forEach((l, j) => {
    const col = l.name === "その他" ? t.muted : t.series[j % 4];
    const len = l.share * 100;
    s += `<circle class="seg" style="animation-delay:${(.3 + j * .12).toFixed(2)}s" cx="${cx}" cy="${cy}" r="${r}" pathLength="100" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="butt" stroke-dasharray="${Math.max(len - .8, .2).toFixed(2)} 100" stroke-dashoffset="${(-acc).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"/>`;
    acc += len;
  });
  return s;
}
const DONUT_CSS = `.seg{animation:ring 1s cubic-bezier(.2,0,0,1) both}@keyframes ring{from{stroke-dasharray:0 100}}`;

function legend(t, x, y, gap = 24, size = 12.5, right) {
  return langs.map((l, j) => {
    const col = l.name === "その他" ? t.muted : t.series[j % 4];
    const ly = y + j * gap;
    return `<circle cx="${x + 5}" cy="${ly - 4}" r="4.5" fill="${col}"/><text x="${x + 16}" y="${ly}" font-size="${size}" fill="${t.ink2}">${esc(l.name)}</text><text x="${right}" y="${ly}" font-size="${size - .5}" font-family="${F_NUM}" fill="${t.muted}" text-anchor="end">${(l.share * 100).toFixed(1)}%</text>`;
  }).join("");
}

function langBar(t, x, y, w, h, id) {
  let acc = 0, s = `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}"/></clipPath><g clip-path="url(#${id})" class="lb">`;
  langs.forEach((l, j) => {
    const col = l.name === "その他" ? t.muted : t.series[j % 4];
    s += `<rect x="${f1(x + acc * w)}" y="${y}" width="${f1(Math.max(l.share * w - 2, 1))}" height="${h}" fill="${col}"/>`;
    acc += l.share;
  });
  return s + "</g>";
}
const LB_CSS = `.lb{transform-box:fill-box;transform-origin:0 50%;animation:lb 1.1s cubic-bezier(.05,.7,.1,1) .3s both}@keyframes lb{from{transform:scaleX(0)}}`;

const names = w => clip(tools.map(x => x.name).join("、"), 13, w);
const OWNER = config.owner;
const langLine = langs.filter(l => l.name !== "その他").map(l => l.name).join(" / ");
const factLine = `${repoCount} リポジトリ・${mine.length} コミット・${firstMonth} から`;
const qcTool = { name: "QC Workbench", desc: portalLead, open: config.portal, qc: true, key: "qc-workbench", date: `ツール ${tools.length}` };
const works = [...recent.map(tool => ({ ...tool, key: repoOf(tool).toLowerCase(), date: ymd(repoInfo(tool).createdAt) }))];

function heroA(mode) {
  const W = 840, H = 240;
  return doc("A", mode, W, H, OWNER, (t) => {
    const L = lens(t, 528, 24, 288, 192, 10, "ln");
    const C = areaChart(t, 528, 24, 288, 192, "ac");
    return {
      defs: L.defs + C.defs, css: C.css,
      body: `${L.under}${C.body}${L.over}
<text x="34" y="96" font-size="12" font-family="${F_NUM}" fill="${t.muted}">github.com/${OWNER}</text>
<text x="29" y="168" font-size="76" font-weight="700" font-family="${F_DISP}" fill="${t.ink}" letter-spacing="-2.5">${OWNER}</text>`
    };
  });
}

function tileA(mode, tool, W = 412) {
  const H = 152, gx = 24, gs = H - 48, tx = gx + gs + 24, tw = W - tx - 32;
  return doc("A", mode, W, H, `${tool.name}：${tool.desc}`, (t) => ({
    body: `${inset(t, gx, 24, gs, gs, 10)}${glyph(t, tool, gx, 24, gs, gs)}
<g class="w" font-family="${F_UI}">
<text x="${tx}" y="48" font-size="18" font-weight="700" fill="${t.ink}">${esc(clip(tool.name, 18, tw))}</text>
${wrap(tool.desc, 14, tw * .94, 2).map((l, i) => `<text x="${tx}" y="${76 + i * 21}" font-size="14" fill="${t.ink2}">${esc(l)}</text>`).join("")}
<text x="${W - 32}" y="${H - 28}" font-size="12" font-family="${F_NUM}" fill="${t.muted}" text-anchor="end">${esc(tool.date)}</text>
</g>
<g class="n" font-family="${F_UI}"><text x="${tx}" y="${H / 2 + 11}" font-size="${W > 600 ? 36 : 30}" font-weight="700" fill="${t.ink}">${esc(clip(tool.name, W > 600 ? 36 : 30, (W - tx - 24) * .82))}</text></g>`
  }), W > 600 ? 600 : 260);
}

function statsA(mode) {
  const W = 840, H = 264;
  const k = [["直近12週のコミット", inWeeks, 1], ["直近7日", in7.length], ["公開中のツール", tools.length], ["これまでのコミット", mine.length]];
  return doc("A", mode, W, H, `活動の記録：直近12週のコミット ${inWeeks}、公開中のツール ${tools.length}`, (t) => {
    const lx = 480, bx = lx + 104, bw = W - 32 - 64 - bx, maxS = Math.max(...langs.map(l => l.share));
    const rows = langs.map((l, j) => {
      const y = 96 + j * 28, col = l.name === "その他" ? t.muted : t.series[j % 4];
      return `<text x="${lx}" y="${y}" font-size="14" fill="${t.ink2}">${esc(l.name)}</text>
<rect x="${bx}" y="${y - 9}" width="${bw}" height="8" rx="4" fill="${t.inset}"/>
<rect class="hb" style="animation-delay:${(.2 + j * .1).toFixed(2)}s" x="${bx}" y="${y - 9}" width="${f1(Math.max(4, bw * l.share / maxS))}" height="8" rx="4" fill="${col}"/>
<text x="${W - 32}" y="${y}" font-size="12" font-family="${F_NUM}" fill="${t.muted}" text-anchor="end">${(l.share * 100).toFixed(1)}%</text>`;
    }).join("");
    return {
      css: `.hb{transform-box:fill-box;transform-origin:0 50%;animation:hb 1s cubic-bezier(.05,.7,.1,1) both}@keyframes hb{from{transform:scaleX(0)}}`,
      body: `<g class="w" font-family="${F_UI}">
<text x="32" y="50" font-size="18" font-weight="700" fill="${t.ink}">活動の記録</text>
<text x="${W - 32}" y="50" font-size="12" fill="${t.muted}" text-anchor="end"><tspan font-family="${F_NUM}">${ymd(now)} ${hm(now)}</tspan> 時点</text>
${k.map(([l, v, hi], i) => { const x = 32 + (i % 2) * 208, y = 96 + Math.floor(i / 2) * 88; return `<text x="${x}" y="${y}" font-size="14" fill="${t.ink2}">${l}</text><text x="${x}" y="${y + 42}" font-size="38" font-weight="600" font-family="${F_NUM}" fill="${hi ? t.accent : t.ink}" letter-spacing="-1">${v}</text>`; }).join("")}
<line x1="${lx - 32}" y1="80" x2="${lx - 32}" y2="${H - 32}" stroke="${t.line}"/>
${rows}
<text x="${lx}" y="${H - 32}" font-size="12" fill="${t.muted}">${firstMonth} から、${repoCount} のリポジトリで</text>
</g>
<g class="n" font-family="${F_UI}">
${k.slice(0, 2).map(([l, v, hi], i) => `<text x="${32 + i * 400}" y="80" font-size="28" fill="${t.ink2}">${i ? "直近7日" : "12週のコミット"}</text><text x="${32 + i * 400}" y="170" font-size="84" font-weight="600" font-family="${F_NUM}" fill="${hi ? t.accent : t.ink}">${v}</text>`).join("")}
<text x="32" y="224" font-size="26" fill="${t.muted}">${esc(langs.slice(0, 2).map(l => `${l.name} ${(l.share * 100).toFixed(0)}%`).join("・"))}</text>
</g>`
    };
  });
}

function listHistory(V, mode, rows, opts = {}) {
  const W = 840, rowH = opts.rowH || 40, top = opts.top || 72;
  const H = top + rows.length * rowH + 24;
  return doc(V, mode, W, H, "最近の更新", (t) => {
    let w = "", n = "";
    rows.forEach((r, i) => {
      const y = top + i * rowH;
      const live = r.date === today;
      if (i) w += `<line x1="32" y1="${y}" x2="${W - 32}" y2="${y}" stroke="${t.line}"/>`;
      if (opts.log) {
        w += `<text x="40" y="${y + 23}" font-size="12.5" font-family="${F_NUM}" fill="${t.muted}">${r.date} ${r.time}</text>`;
        w += `<text x="210" y="${y + 23}" font-size="12.5" font-family="${F_NUM}" fill="${t.accent}">${esc(clip(nameOfRepo(r.repo), 12.5, 150, true))}</text>`;
        w += `<text x="380" y="${y + 23}" font-size="13" fill="${t.ink2}">${esc(clip(r.message, 13, (W - 380 - 44) * .86))}</text>`;
      } else {
        w += `<text x="32" y="${y + 25}" font-size="12" font-family="${F_NUM}" fill="${live ? t.accent : t.muted}">${r.date}</text>`;
        w += `<text x="136" y="${y + 25}" font-size="14" font-weight="700" fill="${t.ink}">${esc(clip(nameOfRepo(r.repo), 14, 184))}</text>`;
        w += `<text x="336" y="${y + 25}" font-size="14" fill="${t.ink2}">${esc(clip(r.message, 14, (W - 336 - 32) * .76))}</text>`;
      }
      const ny = 70 + i * ((H - 90) / rows.length);
      n += `<text x="40" y="${f1(ny + 36)}" font-size="24" font-family="${F_NUM}" fill="${t.muted}">${r.date.slice(5)}</text><text x="140" y="${f1(ny + 36)}" font-size="27" font-weight="700" fill="${t.ink}">${esc(clip(nameOfRepo(r.repo), 27, 640))}</text>`;
    });
    if (opts.log) {
      const y = top + rows.length * rowH;
      w += `<rect class="cur" x="40" y="${y - 4}" width="8" height="15" fill="${t.accent}"/>`;
    }
    return {
      css: `.cur{animation:cur 1.1s steps(1) infinite}@keyframes cur{50%{opacity:0}}`,
      body: `<g font-family="${F_UI}"><text x="32" y="50" font-size="${opts.titleSize || 18}" font-weight="700" fill="${t.ink}" class="w">${opts.title || "最近の更新"}</text>
<text x="${W - 32}" y="50" font-size="12" fill="${t.muted}" text-anchor="end" class="w">リポジトリごとの最新のコミット</text>
<text x="40" y="50" font-size="32" font-weight="700" fill="${t.ink}" class="n">${opts.title || "最近の更新"}</text>
<g class="w">${w}</g><g class="n">${n}</g></g>`
    };
  });
}

function portalB(mode) {
  const W = 520, H = 320;
  return doc("B", mode, W, H, `${OWNER}：${langLine}`, (t) => {
    const C = chart(t, 32, 176, 456, 112, "ch", t.accent, { sec: 6, rx: 6, points: 18 });
    return {
      defs: C.defs, css: C.css,
      body: `${inset(t, 32, 176, 456, 112, 6)}${C.body}
<text x="32" y="44" font-size="11" font-family="${F_NUM}" fill="${t.accent}" letter-spacing="1">github.com/${OWNER}</text>
<text x="30" y="104" font-size="56" font-weight="700" font-family="${F_DISP}" fill="${t.ink}" letter-spacing="-1.5">${OWNER}</text>
<g class="w" font-family="${F_UI}"><text x="32" y="138" font-size="14" fill="${t.ink2}">${esc(langLine)}</text>
<text x="32" y="158" font-size="12" fill="${t.muted}">${esc(factLine)}</text></g>
<g class="n" font-family="${F_UI}"><text x="32" y="150" font-size="28" fill="${t.ink2}">${esc(clip(langLine, 28, 456))}</text></g>`
    };
  }, 340);
}

function gaugeB(mode) {
  const W = 316, H = 320;
  return doc("B", mode, W, H, `活動の記録：直近12週のコミット ${inWeeks}`, (t) => ({
    css: BAR_CSS + LB_CSS + `.lamp{animation:lamp 1.6s ease-in-out infinite}@keyframes lamp{50%{opacity:.25}}`,
    body: `<circle class="lamp" cx="${W - 34}" cy="40" r="4" fill="${t.accent}"/>
<text x="28" y="44" font-size="11" font-family="${F_NUM}" fill="${t.accent}" letter-spacing="1">ACTIVITY</text>
<g class="w" font-family="${F_UI}">
<text x="28" y="104" font-size="48" font-weight="600" font-family="${F_NUM}" fill="${t.ink}">${inWeeks}</text>
<text x="28" y="126" font-size="12" fill="${t.ink2}">直近12週のコミット</text>
${bars(t, 28, 142, 260, 70, "bg", false)}
<text x="28" y="236" font-size="12" fill="${t.muted}">7日 <tspan font-family="${F_NUM}" fill="${t.ink}">${in7.length}</tspan>　累計 <tspan font-family="${F_NUM}" fill="${t.ink}">${mine.length}</tspan>　ツール <tspan font-family="${F_NUM}" fill="${t.ink}">${tools.length}</tspan></text>
${langBar(t, 28, 254, 260, 8, "lbc")}
<text x="28" y="284" font-size="11" fill="${t.muted}">${esc(langs.slice(0, 3).map(l => `${l.name} ${(l.share * 100).toFixed(0)}%`).join("  "))}</text>
</g>
<g class="n" font-family="${F_UI}"><text x="28" y="170" font-size="96" font-weight="600" font-family="${F_NUM}" fill="${t.ink}">${inWeeks}</text><text x="28" y="230" font-size="30" fill="${t.ink2}">12週のコミット</text></g>`
  }), 210);
}

function rowB(mode, tool) {
  const date = tool.qc ? tool.date : `CREATED ${tool.date}`;
  const W = 840, H = 100;
  return doc("B", mode, W, H, `${tool.name}：${tool.desc}`, (t) => ({
    body: `${inset(t, 24, 18, 108, 64, 6)}${glyph(t, tool, 24, 18, 108, 64, .9)}
<g class="w" font-family="${F_UI}">
<text x="152" y="46" font-size="18" font-weight="700" fill="${t.ink}">${esc(clip(tool.name, 18, 420))}</text>
<text x="152" y="70" font-size="13" fill="${t.ink2}">${esc(clip(tool.desc, 13, 560))}</text>
<text x="${W - 56}" y="46" font-size="11.5" font-family="${F_NUM}" fill="${t.muted}" text-anchor="end">${esc(date)}</text>
</g>
<g class="n" font-family="${F_UI}"><text x="152" y="62" font-size="34" font-weight="700" fill="${t.ink}">${esc(clip(tool.name, 34, 600))}</text></g>
<path d="M${W - 40} 44l6 6l-6 6" fill="none" stroke="${t.accent}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`
  }));
}

function qcStrip(V, mode) {
  const W = 840, H = 64;
  return doc(V, mode, W, H, `QC Workbench：${portalLead}`, (t) => ({
    body: `<g class="w" font-family="${F_UI}"><text x="32" y="37" font-size="14" font-weight="700" fill="${t.ink}">QC Workbench</text>
<text x="152" y="37" font-size="14" fill="${t.ink2}">${esc(clip(portalLead, 14, 440))}</text>
<text x="${W - 64}" y="37" font-size="12" font-family="${F_NUM}" fill="${t.muted}" text-anchor="end">kotaooka.github.io</text></g>
<g class="n" font-family="${F_UI}"><text x="32" y="42" font-size="28" font-weight="700" fill="${t.ink}">QC Workbench</text></g>
<path d="M${W - 42} 25l7 7l-7 7" fill="none" stroke="${t.accent}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
  }));
}

function heroC(mode) {
  const W = 840, H = 300;
  return doc("C", mode, W, H, `${OWNER}：${langLine}`, (t) => ({
    body: `<text x="44" y="62" font-size="12.5" font-family="${F_NUM}" fill="${t.muted}" letter-spacing="1.5">github.com/${OWNER}</text>
<text x="38" y="176" font-size="112" font-weight="700" font-family="${F_DISP}" fill="${t.ink}" letter-spacing="-5">${OWNER}</text>
<g class="w" font-family="${F_UI}">
<text x="44" y="224" font-size="17" fill="${t.ink2}">${esc(langLine)}</text>
<text x="44" y="252" font-size="13" fill="${t.muted}">${esc(factLine)}</text>
</g>
<g class="n" font-family="${F_UI}"><text x="44" y="240" font-size="32" fill="${t.ink2}">${esc(clip(langLine, 32, 750))}</text></g>`
  }));
}

function rowC(mode, tool) {
  const date = tool.qc ? tool.date : `作成 ${tool.date}`;
  const W = 840, H = 120;
  return doc("C", mode, W, H, `${tool.name}：${tool.desc}`, (t) => ({
    body: `${inset(t, 24, 20, 120, 80, 40)}${glyph(t, tool, 24, 20, 120, 80, .85)}
<g class="w" font-family="${F_UI}">
<text x="168" y="52" font-size="21" font-weight="700" fill="${t.ink}" letter-spacing="-.2">${esc(clip(tool.name, 21, 440))}</text>
${wrap(tool.desc, 13.5, 600, 2).map((l, i) => `<text x="168" y="${78 + i * 19}" font-size="13.5" fill="${t.ink2}">${esc(l)}</text>`).join("")}
<text x="${W - 44}" y="52" font-size="11.5" font-family="${F_NUM}" fill="${t.muted}" text-anchor="end">${esc(date)}</text>
</g>
<g class="n" font-family="${F_UI}"><text x="168" y="74" font-size="36" font-weight="700" fill="${t.ink}">${esc(clip(tool.name, 36, 620))}</text></g>`
  }));
}

function stripC(mode) {
  const W = 840, H = 210;
  const k = [["直近12週", inWeeks], ["直近7日", in7.length], ["公開中のツール", tools.length], ["これまで", mine.length]];
  return doc("C", mode, W, H, `活動の記録：直近12週のコミット ${inWeeks}`, (t) => ({
    css: LB_CSS,
    body: `<g class="w" font-family="${F_UI}">
${k.map(([l, v], i) => `<text x="${44 + i * 190}" y="58" font-size="12.5" fill="${t.muted}">${l}</text><text x="${44 + i * 190}" y="112" font-size="50" font-weight="600" font-family="${F_NUM}" fill="${i ? t.ink : t.accent}" letter-spacing="-1">${v}</text>`).join("")}
${langBar(t, 44, 140, W - 88, 10, "lbc")}
${langs.map((l, j) => `<circle cx="${50 + j * 150}" cy="172" r="4.5" fill="${l.name === "その他" ? t.muted : t.series[j % 4]}"/><text x="${62 + j * 150}" y="176" font-size="12" fill="${t.ink2}">${esc(l.name)} <tspan font-family="${F_NUM}" fill="${t.muted}">${(l.share * 100).toFixed(0)}%</tspan></text>`).join("")}
</g>
<g class="n" font-family="${F_UI}">
${k.slice(0, 2).map(([l, v], i) => `<text x="${44 + i * 400}" y="66" font-size="28" fill="${t.muted}">${l}</text><text x="${44 + i * 400}" y="150" font-size="80" font-weight="600" font-family="${F_NUM}" fill="${i ? t.ink : t.accent}">${v}</text>`).join("")}
</g>`
  }));
}

const out = new URL("out/", import.meta.url);
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
const files = {};
const page = {};
const pic = (V, base, alt, width = "100%", href = "#") => `<a href="${href}"><picture><source media="(prefers-color-scheme: dark)" srcset="${V}/${base}-dark.svg"><img src="${V}/${base}-light.svg" width="${width}" alt="${esc(alt)}"></picture></a>`;
for (const mode of ["light", "dark"]) {
  files[`A/hero-${mode}.svg`] = heroA(mode);
  files[`A/stats-${mode}.svg`] = statsA(mode);
  files[`A/history-${mode}.svg`] = listHistory("A", mode, historyRows(6));
  files[`B/portal-${mode}.svg`] = portalB(mode);
  files[`B/gauge-${mode}.svg`] = gaugeB(mode);
  files[`B/log-${mode}.svg`] = listHistory("B", mode, historyRows(8), { log: true, rowH: 32, title: "更新ログ" });
  files[`C/hero-${mode}.svg`] = heroC(mode);
  files[`C/strip-${mode}.svg`] = stripC(mode);
  files[`C/history-${mode}.svg`] = listHistory("C", mode, historyRows(5), { rowH: 40, titleSize: 18 });
  for (const V of ["A", "B", "C"]) files[`${V}/qc-${mode}.svg`] = qcStrip(V, mode);
  works.forEach((tool, i) => {
    files[`A/tile-${tool.key}-${mode}.svg`] = tileA(mode, tool, i ? 412 : 840);
    files[`B/row-${tool.key}-${mode}.svg`] = rowB(mode, tool);
    files[`C/row-${tool.key}-${mode}.svg`] = rowC(mode, tool);
  });
}
page.A = `${pic("A", "hero", OWNER)}\n<h3>作ったもの</h3>\n<p>${works.map((w, i) => pic("A", `tile-${w.key}`, w.name, i ? "50%" : "100%")).join("")}${pic("A", "qc", "QC Workbench")}</p>\n<p>${pic("A", "stats", "活動の記録")}${pic("A", "history", "最近の更新")}</p>`;
page.B = `<p>${pic("B", "portal", OWNER, "61.6%")}${pic("B", "gauge", "活動の記録", "37.4%")}</p>\n${works.map(w => pic("B", `row-${w.key}`, w.name)).join("\n")}\n${pic("B", "qc", "QC Workbench")}\n<p></p>${pic("B", "log", "更新ログ")}`;
page.C = `${pic("C", "hero", OWNER)}\n<h3>作ったもの</h3>\n${works.map(w => pic("C", `row-${w.key}`, w.name)).join("\n")}\n${pic("C", "qc", "QC Workbench")}\n<p></p>${pic("C", "strip", "活動の記録")}\n<p></p>${pic("C", "history", "最近の更新")}`;
for (const [name, svg] of Object.entries(files)) {
  await mkdir(new URL(name.split("/")[0] + "/", out), { recursive: true });
  await writeFile(new URL(name, out), svg);
}
for (const [V, html] of Object.entries(page)) {
  for (const mode of ["light", "dark"]) {
    await writeFile(new URL(`page-${V}-${mode}.html`, out), `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
:root{color-scheme:${mode}}body{margin:0;background:${mode === "dark" ? "#0d1117" : "#ffffff"};color:${mode === "dark" ? "#e6edf3" : "#1f2328"};font-family:-apple-system,"Segoe UI","Noto Sans",Helvetica,Arial,sans-serif,"BIZ UDPGothic"}
.box{max-width:830px;margin:24px auto;padding:0 16px}.md{border:1px solid ${mode === "dark" ? "#30363d" : "#d1d9e0"};border-radius:6px;padding:24px}
h3{font-size:1.25em;margin:24px 0 16px}p{margin:0 0 16px}img{max-width:100%;box-sizing:content-box;vertical-align:middle}a{color:inherit}
.hd{font-size:12px;color:#8b949e;margin-bottom:8px}
</style></head><body><div class="box"><div class="hd">kotaooka / README.md</div><div class="md">${html.replaceAll(`-dark.svg"><img src="${V}/`, `-dark.svg"><img src="${V}/`).replace(/<source[^>]*>/g, m => mode === "dark" ? m.replace('media="(prefers-color-scheme: dark)" ', "") : "")}</div></div></body></html>`);
  }
}
console.log(Object.keys(files).length, "svg");
