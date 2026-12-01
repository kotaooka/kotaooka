import { readFile, writeFile, mkdir, rm } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import vm from "node:vm";
import { THEMES, glass, R_IN } from "./glass.mjs";

const root = process.env.PROFILE_DIR ? pathToFileURL(process.env.PROFILE_DIR.replace(/\/?$/, "/")) : new URL("../", import.meta.url);
const config = JSON.parse(await readFile(new URL("profile.config.json", root), "utf8"));
const data = JSON.parse(await readFile(new URL("data.json", root), "utf8"));
const OWNER = config.owner;

const F_UI = `'BIZ UDPGothic','Hiragino Sans','Yu Gothic UI','Meiryo','Noto Sans CJK JP',system-ui,sans-serif`;
const F_NUM = `'IBM Plex Mono',ui-monospace,Consolas,'SFMono-Regular',monospace`;
const F_DISP = `'Segoe UI Variable Display','SF Pro Display','Inter Display','Inter','Segoe UI',${F_UI}`;
const T = { disp: 76, num: 38, head: 18, body: 14, note: 12 };

const XML_BAD = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;
const esc = s => String(s).replace(/[\t\n\r]/g, " ").replace(XML_BAD, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const f1 = n => +n.toFixed(1);
function textWidth(s, size, mono = false) {
  let w = 0;
  for (const ch of s) {
    const c = ch.codePointAt(0);
    if (c >= 0x2e80 || (c >= 0xff00 && c <= 0xffef)) w += 1;
    else if (mono) w += 0.6;
    else if (ch === " ") w += 0.3;
    else if (/[A-Z0-9]/.test(ch)) w += 0.66;
    else w += 0.56;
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
const sumBy = (arr, fn) => arr.reduce((a, x) => a + fn(x), 0);

function loadPortal(html) {
  const start = html.indexOf("const groups");
  const end = html.indexOf("// ===== 表示テーマ");
  if (start < 0 || end < 0) throw new Error("入口ページの tools 配列が見つかりません");
  const ctx = vm.createContext({ Math });
  vm.runInContext(html.slice(start, end) + "\n;globalThis.__out = { groups, tools, figs };", ctx, { timeout: 2000 });
  return ctx.__out;
}
const { tools, figs } = loadPortal(data.portalHtml);
const portalLead = ((data.portalHtml.match(/<p class="lead">([^<]+)<\/p>/) || [])[1] || "").trim();
const repoOf = t => t.repo.replace(/\/+$/, "").split("/").pop();
const toolByRepo = Object.fromEntries(tools.map(t => [repoOf(t).toLowerCase(), t]));
const nameOfRepo = r => r.toLowerCase() === `${OWNER}.github.io`.toLowerCase() ? "QC Workbench" : (toolByRepo[r.toLowerCase()]?.name || r);
function figSvg(key, t) {
  const fn = figs[key];
  if (!fn) return "";
  return fn.call(figs)
    .replaceAll("var(--fig-weak)", t.figWeak)
    .replaceAll("var(--panel)", t.surface)
    .replaceAll('"var(--f-num)"', `"${F_NUM}"`);
}

const exclude = new Set([`${OWNER}.github.io`, ...(config.recentExclude || [])].map(s => s.toLowerCase()));
const works = data.repos
  .filter(r => r.createdAt && !r.archived && !exclude.has(r.name.toLowerCase()))
  .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  .slice(0, config.recentCount)
  .map(r => ({
    ...(toolByRepo[r.name.toLowerCase()] || { name: r.name, desc: r.description || "（説明なし）", open: r.url, fig: null, lang: r.language || "" }),
    key: r.name.toLowerCase(),
    date: ymd(r.createdAt)
  }));

const mine = data.commits.slice().sort((a, b) => b.date.localeCompare(a.date));
const in7 = mine.filter(c => daysAgo(c.date) <= 7);
const firstMonth = mine.length ? ymd(mine[mine.length - 1].date).slice(0, 7) : "";
const repoCount = new Set(mine.map(c => c.repo)).size;
const langTotals = {};
for (const ls of Object.values(data.languages)) for (const [k, v] of Object.entries(ls)) langTotals[k] = (langTotals[k] || 0) + v;
const langAll = sumBy(Object.values(langTotals), v => v) || 1;
let langs = Object.entries(langTotals).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ name: k, share: v / langAll }));
if (langs.length > 5) langs = [...langs.slice(0, 4), { name: "その他", share: sumBy(langs.slice(4), l => l.share) }];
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

function doc(mode, W, H, label, parts, narrowPx = 600) {
  const t = THEMES[mode];
  const g = glass(W, H, t);
  const p = parts(t);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
<defs>${g.defs}${p.defs || ""}</defs>
<style>${g.css}${p.css || ""}
.n{display:none}
@media (max-width: ${narrowPx}px){.w{display:none}.n{display:inline}}
@media (prefers-reduced-motion: reduce){*{animation:none!important}.sheen{display:none}}
</style>
${g.back}
${p.body}
${g.front}
</svg>`;
}

function inset(t, x, y, w, h) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${R_IN}" fill="${t.inset}"/><rect x="${x + .5}" y="${y + .5}" width="${w - 1}" height="${h - 1}" rx="${R_IN}" fill="none" stroke="${t.insetLine}"/>`;
}

const ABBR = { Kotlin: "Kt", JavaScript: "Js", TypeScript: "Ts", Python: "Py", HTML: "Ht", CSS: "Cs", Shell: "Sh", Java: "Jv", "C#": "C#", PowerShell: "Ps", Go: "Go", Rust: "Rs" };
function glyph(t, tool, x, y, w, h) {
  if (tool.fig && figs[tool.fig]) {
    const s = Math.min(w / 132, h / 88) * .9;
    return `<svg x="${f1(x + (w - 132 * s) / 2)}" y="${f1(y + (h - 88 * s) / 2)}" width="${f1(132 * s)}" height="${f1(88 * s)}" viewBox="0 0 132 88" overflow="visible"><g color="${t.accent}">${figSvg(tool.fig, t)}</g></svg>`;
  }
  const ab = tool.lang ? (ABBR[tool.lang] || tool.lang.slice(0, 2)) : "</>";
  const fs = Math.min(h * .4, w * .34);
  return `<text x="${f1(x + w / 2)}" y="${f1(y + h / 2 + fs * .2)}" font-size="${f1(fs)}" font-weight="600" font-family="${F_NUM}" fill="${t.accent}" text-anchor="middle">${esc(ab)}</text>
<text x="${f1(x + w / 2)}" y="${f1(y + h / 2 + fs * .2 + 18)}" font-size="${T.note}" font-family="${F_NUM}" fill="${t.muted}" text-anchor="middle">${esc(clip(tool.lang || "", T.note, w - 12, true))}</text>`;
}

function lens(t, x, y, w, h) {
  return {
    defs: `<linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.accent}"/><stop offset="1" stop-color="${t.accent2}"/></linearGradient>
<linearGradient id="lh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>`,
    under: `<rect x="${x}" y="${y + 6}" width="${w}" height="${h}" rx="${R_IN}" fill="${t.shadow}" fill-opacity=".22"/>
<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${R_IN}" fill="url(#lg)" fill-opacity=".88"/>`,
    over: `<rect x="${x}" y="${y}" width="${w}" height="${f1(h * .55)}" rx="${R_IN}" fill="url(#lh)"/>
<rect x="${x + .6}" y="${y + .6}" width="${w - 1.2}" height="${h - 1.2}" rx="${R_IN}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.2"/>`
  };
}

function areaChart(t, x, y, w, h) {
  const pad = { l: 16, r: 16, t: 64, b: 32 };
  const top = Math.max(...weeks, 1) * 1.08;
  const px = i => x + pad.l + (w - pad.l - pad.r) * i / (weeks.length - 1);
  const py = a => y + h - pad.b - (h - pad.t - pad.b) * a / top;
  const P = weeks.map((a, i) => [px(i), py(a)]);
  const base = py(0);
  let d = `M${f1(P[0][0])} ${f1(P[0][1])}`;
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, Math.min(base, p1[1] + (p2[1] - p0[1]) / 6)];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, Math.min(base, p2[1] - (p3[1] - p1[1]) / 6)];
    d += `C${f1(c1[0])} ${f1(c1[1])} ${f1(c2[0])} ${f1(c2[1])} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  const last = P[P.length - 1], fg = t.mark;
  return {
    defs: `<linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${fg}" stop-opacity=".55"/><stop offset="1" stop-color="${fg}" stop-opacity="0"/></linearGradient>
<clipPath id="ac"><rect class="wipe" x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath>`,
    css: `
.wipe{transform-box:fill-box;transform-origin:0 50%;animation:wipe 10s cubic-bezier(.2,0,0,1) infinite}
@keyframes wipe{0%{transform:scaleX(0)}24%,92%{transform:scaleX(1);opacity:1}100%{transform:scaleX(1);opacity:0}}
.ping{animation:ping 2.4s cubic-bezier(.2,0,0,1) 2.4s infinite}
@keyframes ping{from{transform:scale(1);opacity:.9}to{transform:scale(3.2);opacity:0}}`,
    body: `<g class="w" font-family="${F_UI}" fill="${fg}">
<text x="${x + 16}" y="${y + 28}" font-size="${T.note}" fill-opacity=".85">週ごとのコミット</text>
<text x="${x + 16}" y="${y + 52}" font-size="${T.head}" font-family="${F_NUM}" font-weight="600">${inWeeks}<tspan font-size="${T.note}" font-family="${F_UI}" font-weight="400" fill-opacity=".8"> / 12週</tspan></text>
<text x="${x + pad.l}" y="${y + h - 12}" font-size="${T.note}" fill-opacity=".75">12週前</text>
<text x="${x + w - pad.r}" y="${y + h - 12}" font-size="${T.note}" fill-opacity=".85" text-anchor="end">今週 ${weeks[weeks.length - 1]}</text>
</g>
<g clip-path="url(#ac)"><path d="${d}L${f1(last[0])} ${f1(base)}L${f1(P[0][0])} ${f1(base)}Z" fill="url(#ag)"/><path d="${d}" fill="none" stroke="${fg}" stroke-width="2.2" stroke-linecap="round"/></g>
<circle class="ping" style="transform-origin:${f1(last[0])}px ${f1(last[1])}px" cx="${f1(last[0])}" cy="${f1(last[1])}" r="5" fill="none" stroke="${fg}" stroke-width="1.5"/>
<circle cx="${f1(last[0])}" cy="${f1(last[1])}" r="4" fill="${fg}"/>`
  };
}

function hero(mode) {
  const W = 840, H = 240, lx = 528, ly = 24, lw = 288, lh = 192;
  return doc(mode, W, H, OWNER, t => {
    const L = lens(t, lx, ly, lw, lh);
    const C = areaChart(t, lx, ly, lw, lh);
    return {
      defs: L.defs + C.defs, css: C.css,
      body: `${L.under}${C.body}${L.over}
<text x="34" y="96" font-size="${T.note}" font-family="${F_NUM}" fill="${t.muted}" class="w">github.com/${OWNER}</text>
<text x="29" y="168" font-size="${T.disp}" font-weight="700" font-family="${F_DISP}" fill="${t.ink}" letter-spacing="-2.5">${esc(clip(OWNER, T.disp, lx - 56))}</text>`
    };
  });
}

function tile(mode, tool, W) {
  const H = 152, gx = 24, gs = H - 48, tx = gx + gs + 24, tw = W - tx - 32;
  const nameN = W > 600 ? 36 : 30;
  return doc(mode, W, H, `${tool.name}：${tool.desc}`, t => ({
    body: `${inset(t, gx, 24, gs, gs)}${glyph(t, tool, gx, 24, gs, gs)}
<g class="w" font-family="${F_UI}">
<text x="${tx}" y="48" font-size="${T.head}" font-weight="700" fill="${t.ink}">${esc(clip(tool.name, T.head, tw))}</text>
${wrap(tool.desc, T.body, tw * .94, 2).map((l, i) => `<text x="${tx}" y="${76 + i * 21}" font-size="${T.body}" fill="${t.ink2}">${esc(l)}</text>`).join("")}
<text x="${W - 32}" y="${H - 28}" font-size="${T.note}" font-family="${F_NUM}" fill="${t.muted}" text-anchor="end">${esc(tool.date)}</text>
</g>
<g class="n" font-family="${F_UI}"><text x="${tx}" y="${H / 2 + 11}" font-size="${nameN}" font-weight="700" fill="${t.ink}">${esc(clip(tool.name, nameN, (W - tx - 24) * .82))}</text></g>`
  }), W > 600 ? 600 : 260);
}

function strip(mode, { title, lead, meta, label }) {
  const W = 840, H = 80, y = 46, lx = f1(32 + textWidth(title, T.head) * 1.2 + 24);
  return doc(mode, W, H, label, t => ({
    body: `<g class="w" font-family="${F_UI}"><text x="32" y="${y}" font-size="${T.head}" font-weight="700" fill="${t.ink}">${esc(title)}</text>
<text x="${lx}" y="${y - 1}" font-size="${T.body}" fill="${t.ink2}">${esc(clip(lead, T.body, W - 96 - lx - textWidth(meta, T.note, true) - 24))}</text>
<text x="${W - 64}" y="${y - 1}" font-size="${T.note}" font-family="${F_NUM}" fill="${t.muted}" text-anchor="end">${esc(meta)}</text></g>
<g class="n" font-family="${F_UI}"><text x="32" y="${y + 6}" font-size="32" font-weight="700" fill="${t.ink}">${esc(clip(title, 32, W - 120))}</text></g>
<path d="M${W - 42} ${H / 2 - 7}l7 7l-7 7" fill="none" stroke="${t.accent}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
  }));
}

function linkCard(mode, l, W) {
  const H = 80, y = 46, lx = f1(32 + textWidth(l.label, T.head) * 1.2 + 16), big = W > 600 ? 32 : 36;
  return doc(mode, W, H, `${l.label}：${l.text}`, t => ({
    body: `<g class="w" font-family="${F_UI}"><text x="32" y="${y}" font-size="${T.head}" font-weight="700" font-family="${F_DISP}" fill="${t.ink}">${esc(l.label)}</text>
<text x="${lx}" y="${y - 1}" font-size="${T.body}" fill="${t.ink2}">${esc(clip(l.text, T.body, W - lx - 72))}</text></g>
<g class="n" font-family="${F_DISP}"><text x="32" y="${y + 6}" font-size="${big}" font-weight="700" fill="${t.ink}">${esc(clip(l.label, big, W - 100))}</text></g>
<path d="M${W - 42} ${H / 2 - 7}l7 7l-7 7" fill="none" stroke="${t.accent}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
  }), W > 600 ? 600 : 260);
}

function stats(mode) {
  const W = 840, H = 264;
  const k = [["直近12週のコミット", inWeeks, true], ["直近7日", in7.length], ["公開中のツール", tools.length], ["これまでのコミット", mine.length]];
  return doc(mode, W, H, `活動の記録：直近12週のコミット ${inWeeks}、公開中のツール ${tools.length}`, t => {
    const lx = 480, bx = lx + 104, bw = W - 32 - 64 - bx, maxS = Math.max(...langs.map(l => l.share), .01);
    const rows = langs.map((l, j) => {
      const y = 96 + j * 28, col = l.name === "その他" ? t.muted : t.series[j % 4];
      return `<text x="${lx}" y="${y}" font-size="${T.body}" fill="${t.ink2}">${esc(clip(l.name, T.body, 96))}</text>
<rect x="${bx}" y="${y - 9}" width="${bw}" height="8" rx="4" fill="${t.inset}"/>
<rect class="hb" style="animation-delay:${(.2 + j * .1).toFixed(2)}s" x="${bx}" y="${y - 9}" width="${f1(Math.max(4, bw * l.share / maxS))}" height="8" rx="4" fill="${col}"/>
<text x="${W - 32}" y="${y}" font-size="${T.note}" font-family="${F_NUM}" fill="${t.muted}" text-anchor="end">${(l.share * 100).toFixed(1)}%</text>`;
    }).join("");
    const top2 = langs.filter(l => l.name !== "その他").slice(0, 2).map(l => `${l.name} ${(l.share * 100).toFixed(0)}%`).join("・");
    return {
      css: `
.hb{transform-box:fill-box;transform-origin:0 50%;animation:hb 1s cubic-bezier(.05,.7,.1,1) both}
@keyframes hb{from{transform:scaleX(0)}}`,
      body: `<g class="w" font-family="${F_UI}">
<text x="32" y="50" font-size="${T.head}" font-weight="700" fill="${t.ink}">活動の記録</text>
<text x="${W - 32}" y="50" font-size="${T.note}" fill="${t.muted}" text-anchor="end"><tspan font-family="${F_NUM}">${ymd(now)} ${hm(now)}</tspan> 時点</text>
${k.map(([l, v, hi], i) => { const x = 32 + (i % 2) * 208, y = 96 + Math.floor(i / 2) * 88; return `<text x="${x}" y="${y}" font-size="${T.body}" fill="${t.ink2}">${l}</text><text x="${x}" y="${y + 42}" font-size="${T.num}" font-weight="600" font-family="${F_NUM}" fill="${hi ? t.accent : t.ink}" letter-spacing="-1">${v}</text>`; }).join("")}
<line x1="${lx - 32}" y1="80" x2="${lx - 32}" y2="${H - 32}" stroke="${t.line}"/>
${rows}
${mine.length ? `<text x="${lx}" y="${H - 32}" font-size="${T.note}" fill="${t.muted}">${firstMonth} から、${repoCount} のリポジトリで</text>` : ""}
</g>
<g class="n" font-family="${F_UI}">
<text x="32" y="80" font-size="28" fill="${t.ink2}">12週のコミット</text><text x="32" y="170" font-size="84" font-weight="600" font-family="${F_NUM}" fill="${t.accent}">${inWeeks}</text>
<text x="432" y="80" font-size="28" fill="${t.ink2}">直近7日</text><text x="432" y="170" font-size="84" font-weight="600" font-family="${F_NUM}" fill="${t.ink}">${in7.length}</text>
<text x="32" y="224" font-size="26" fill="${t.muted}">${esc(clip(top2, 26, 760))}</text>
</g>`
    };
  });
}

function history(mode) {
  const rows = historyRows();
  const W = 840, rowH = 40, top = 72;
  const H = top + Math.max(rows.length, 1) * rowH + 24;
  return doc(mode, W, H, "最近の更新", t => {
    let w = "", n = "";
    rows.forEach((r, i) => {
      const y = top + i * rowH, live = r.date === today;
      if (i) w += `<line x1="32" y1="${y}" x2="${W - 32}" y2="${y}" stroke="${t.line}"/>`;
      w += `<text x="32" y="${y + 25}" font-size="${T.note}" font-family="${F_NUM}" fill="${live ? t.accent : t.muted}">${r.date}</text>`;
      w += `<text x="136" y="${y + 25}" font-size="${T.body}" font-weight="700" fill="${t.ink}">${esc(clip(nameOfRepo(r.repo), T.body, 184))}</text>`;
      w += `<text x="336" y="${y + 25}" font-size="${T.body}" fill="${t.ink2}">${esc(clip(r.message, T.body, (W - 336 - 32) * .9))}</text>`;
      const ny = 70 + i * ((H - 90) / rows.length);
      n += `<text x="32" y="${f1(ny + 36)}" font-size="24" font-family="${F_NUM}" fill="${live ? t.accent : t.muted}">${r.date.slice(5)}</text><text x="132" y="${f1(ny + 36)}" font-size="27" font-weight="700" fill="${t.ink}">${esc(clip(nameOfRepo(r.repo), 27, 640))}</text>`;
    });
    if (!rows.length) w += `<text x="32" y="${top + 25}" font-size="${T.body}" fill="${t.muted}">まだコミットがありません</text>`;
    return {
      body: `<g font-family="${F_UI}">
<g class="w"><text x="32" y="50" font-size="${T.head}" font-weight="700" fill="${t.ink}">最近の更新</text>
<text x="${W - 32}" y="50" font-size="${T.note}" fill="${t.muted}" text-anchor="end">リポジトリごとの最新のコミット</text>${w}</g>
<g class="n"><text x="32" y="50" font-size="32" font-weight="700" fill="${t.ink}">最近の更新</text>${n}</g>
</g>`
    };
  });
}

function pairWidths(n) {
  return [...Array(n)].map((_, i) => i < n - (n % 2) ? 412 : 840);
}

function tileWidths(n) {
  const out = [];
  for (let i = 0; i < n; i++) out.push(i === 0 || (i === n - 1 && (n - 1) % 2 === 1) ? 840 : 412);
  return out;
}

const out = new URL("assets/", root);
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
const files = {};
const widths = tileWidths(works.length);
const links = (config.links || []).map(l => ({ ...l, key: l.label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "link" }));
const linkWidths = pairWidths(links.length);
const reposUrl = `https://github.com/${OWNER}?tab=repositories`;
for (const mode of ["light", "dark"]) {
  files[`hero-${mode}.svg`] = hero(mode);
  files[`qc-${mode}.svg`] = strip(mode, { title: "QC Workbench", lead: portalLead, meta: "kotaooka.github.io", label: `QC Workbench：${portalLead}` });
  files[`repos-${mode}.svg`] = strip(mode, { title: "GitHub のリポジトリ", lead: `公開 ${data.repos.length} 件`, meta: `github.com/${OWNER}`, label: `GitHub のリポジトリ：公開 ${data.repos.length} 件` });
  links.forEach((l, i) => { files[`link-${l.key}-${mode}.svg`] = linkCard(mode, l, linkWidths[i]); });
  files[`stats-${mode}.svg`] = stats(mode);
  files[`history-${mode}.svg`] = history(mode);
  works.forEach((tool, i) => { files[`tile-${tool.key}-${widths[i]}-${mode}.svg`] = tile(mode, tool, widths[i]); });
}
for (const [name, svg] of Object.entries(files)) await writeFile(new URL(name, out), svg);

const ver = new Date(now).getTime().toString(36);
const pic = (base, alt, width = "100%") =>
  `<picture><source media="(prefers-color-scheme: dark)" srcset="./assets/${base}-dark.svg?v=${ver}"><img src="./assets/${base}-light.svg?v=${ver}" width="${width}" alt="${esc(alt)}"></picture>`;
const link = (href, inner) => `<a href="${href}">${inner}</a>`;

let md = `<!-- このファイルは scripts/render.mjs が自動で作ります。直接は編集せず、profile.config.json か scripts/ を直してください -->

${pic("hero", OWNER)}
${links.length ? `\n<p>${links.map((l, i) => link(l.url, pic(`link-${l.key}`, `${l.label}：${l.text}`, linkWidths[i] > 600 ? "100%" : "50%"))).join("")}</p>\n` : ""}
### 作ったもの

<p>${works.map((tool, i) => link(tool.open, pic(`tile-${tool.key}-${widths[i]}`, `${tool.name}：${tool.desc}`, widths[i] > 600 ? "100%" : "50%"))).join("")}${link(config.portal, pic("qc", `QC Workbench：${portalLead}`))}${link(reposUrl, pic("repos", `GitHub のリポジトリ：公開 ${data.repos.length} 件`))}</p>

<p>${pic("stats", "活動の記録")}${pic("history", "最近の更新")}</p>
`;
if (config.support) md += `\n<p align="right"><sub><a href="${config.support}">☕ 開発を応援する（Buy Me a Coffee）</a></sub></p>\n`;
await writeFile(new URL("README.md", root), md);
console.log(`svg ${Object.keys(files).length} / works ${works.length} / tools ${tools.length} / history ${historyRows().length}`);
