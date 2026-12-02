import { readFileSync } from "node:fs";

const FONTS = JSON.parse(readFileSync(new URL("./fonts/glyphs.json", import.meta.url), "utf8"));

export const F_UI = `'Manrope','Segoe UI','Hiragino Sans','BIZ UDPGothic','Yu Gothic UI','Meiryo','Noto Sans CJK JP',system-ui,sans-serif`;

const XML_BAD = /[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;
export const clean = s => String(s ?? "").replace(/[\t\n\r]/g, " ").replace(XML_BAD, "");
export const esc = s => clean(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const f1 = n => +n.toFixed(2);

export const canPath = (s, style) => [...clean(s)].every(ch => FONTS[style].glyphs[ch]);

function estWidth(s, size) {
  let w = 0;
  for (const ch of s) {
    const c = ch.codePointAt(0);
    if (c >= 0x2e80 || (c >= 0xff00 && c <= 0xffef)) w += 1;
    else if (ch === " ") w += 0.3;
    else if (/[A-Z0-9]/.test(ch)) w += 0.66;
    else w += 0.56;
  }
  return w * size;
}

export function width(s, style, size, track = 0) {
  s = clean(s);
  if (!canPath(s, style)) return estWidth(s, size);
  const g = FONTS[style].glyphs;
  const chars = [...s];
  return chars.reduce((a, ch) => a + g[ch][0], 0) * size / 1000 + track * size * Math.max(chars.length - 1, 0);
}

export function fit(s, style, size, max, track = 0) {
  s = clean(s);
  if (width(s, style, size, track) <= max) return s;
  const chars = [...s];
  while (chars.length && width(chars.join("").trimEnd() + "…", style, size, track) > max) chars.pop();
  return chars.join("").trimEnd() + "…";
}

export function wrap(s, style, size, max, lines) {
  s = clean(s);
  const out = [];
  let cur = "";
  for (const ch of s) {
    if (cur && width(cur + ch, style, size) > max) {
      if (/[、。，．）」』]/.test(ch)) { cur += ch; continue; }
      out.push(cur.trimEnd()); cur = ch === " " ? "" : ch;
    } else cur += ch;
  }
  if (cur) out.push(cur);
  if (out.length > lines) {
    out.length = lines;
    out[lines - 1] = fit(out[lines - 1] + "…", style, size, max).replace(/……$/, "…");
  }
  return out;
}

export class Typesetter {
  constructor() { this.used = new Set(); }

  text(s, { style = "text", size = 14, x = 0, y = 0, fill = "currentColor", anchor = "start", max = Infinity, track = 0, cls = "", id = "", opacity } = {}) {
    s = fit(s, style, size, max, track);
    const w = width(s, style, size, track);
    const x0 = anchor === "end" ? x - w : anchor === "middle" ? x - w / 2 : x;
    const attrs = `${cls ? ` class="${cls}"` : ""}${id ? ` id="${id}"` : ""}${opacity != null ? ` fill-opacity="${opacity}"` : ""}`;
    if (!canPath(s, style)) {
      const weight = style === "bold" || style === "display" ? 700 : 400;
      return `<text x="${f1(x0)}" y="${f1(y)}" font-size="${size}" font-weight="${weight}" font-family="${F_UI}" fill="${fill}"${attrs} data-text="${esc(s)}">${esc(s)}</text>`;
    }
    const g = FONTS[style].glyphs;
    const k = size / 1000;
    let pos = 0, uses = "";
    for (const ch of s) {
      const code = ch.codePointAt(0).toString(16);
      if (g[ch][1]) {
        this.used.add(`${style}:${ch}`);
        uses += `<use href="#${style[0]}${code}" x="${f1(pos)}"/>`;
      }
      pos += g[ch][0] + track * 1000;
    }
    return `<g transform="translate(${f1(x0)} ${f1(y)}) scale(${f1(k * 1000) / 1000})" fill="${fill}"${attrs} data-text="${esc(s)}">${uses}</g>`;
  }

  defs() {
    let out = "";
    for (const key of this.used) {
      const [style, ch] = [key.slice(0, key.indexOf(":")), key.slice(key.indexOf(":") + 1)];
      out += `<path id="${style[0]}${ch.codePointAt(0).toString(16)}" d="${FONTS[style].glyphs[ch][1]}"/>`;
    }
    return out;
  }
}
