export const C = {
  night: "#070514",
  surface: "rgba(20,12,50,.62)",
  border: "rgba(255,255,255,.08)",
  text: "#f2eeff",
  muted: "#b3abd6",
  magenta: "#ff3dcb",
  cyan: "#3df5ff",
  violet: "#a99cff",
  yellow: "#ffd23d",
  green: "#5bff9e"
};

export const M = 6, R = 14;

const f = n => +n.toFixed(1);

export function card(W, H, { surface = true, glow = 1, accent = C.violet } = {}) {
  const iw = W - 2 * M, ih = H - 2 * M;
  const big = Math.max(iw, ih * 2);
  const blobs = [
    [C.magenta, .1, -.1, .55, .34 * glow, "b1"],
    [C.cyan, .95, .1, .5, .24 * glow, "b2"],
    [C.violet, .6, 1.1, .45, .26 * glow, "b3"]
  ];
  const grads = blobs.map(([c, , , , o, id]) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${f(o * 100) / 100}"/><stop offset=".5" stop-color="${c}" stop-opacity="${f(o * 40) / 100}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join("");
  const shapes = blobs.map(([, x, y, s, , id]) => `<circle class="${id}" cx="${f(M + iw * x)}" cy="${f(M + ih * y)}" r="${f(big * s)}" fill="url(#${id})"/>`).join("");
  const dx = f(iw * .12), dy = f(ih * .25);
  const defs = `${grads}
<clipPath id="cc"><rect x="${M}" y="${M}" width="${iw}" height="${ih}" rx="${R}"/></clipPath>
<linearGradient id="edge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${accent}" stop-opacity=".95"/><stop offset=".45" stop-color="${accent}" stop-opacity=".35"/><stop offset="1" stop-color="${C.violet}" stop-opacity=".5"/></linearGradient>
<pattern id="gr" width="7" height="7" patternUnits="userSpaceOnUse"><rect x="1" y="2" width="1" height="1" fill="#fff" fill-opacity=".05"/><rect x="5" y="5" width="1" height="1" fill="#fff" fill-opacity=".04"/><rect x="4" y="0" width="1" height="1" fill="#000" fill-opacity=".12"/></pattern>`;
  const css = `
.b1{animation:b1 14s ease-in-out infinite alternate}
.b2{animation:b2 17s ease-in-out infinite alternate}
.b3{animation:b3 12s ease-in-out infinite alternate}
@keyframes b1{to{transform:translate(${dx}px,${dy}px)}}
@keyframes b2{to{transform:translate(${-dx}px,${dy}px)}}
@keyframes b3{to{transform:translate(${f(dx * .7)}px,${-dy}px)}}
.hum{animation:hum 5s ease-in-out infinite alternate}@keyframes hum{to{opacity:.55}}`;
  const back = `<g clip-path="url(#cc)"><rect x="${M}" y="${M}" width="${iw}" height="${ih}" fill="${C.night}"/>${shapes}${surface ? `<rect x="${M}" y="${M}" width="${iw}" height="${ih}" fill="${C.surface}"/>` : ""}<rect x="${M}" y="${M}" width="${iw}" height="${ih}" fill="url(#gr)"/></g>`;
  const edge = (sw, stroke, op) => `<rect x="${M + .5}" y="${M + .5}" width="${iw - 1}" height="${ih - 1}" rx="${R}" fill="none" stroke="${stroke}" stroke-width="${sw}"${op ? ` stroke-opacity="${op}"` : ""}/>`;
  const front = `<g class="hum">${edge(7, accent, .07)}${edge(3.5, accent, .16)}</g>${edge(1.2, "url(#edge)")}
<path d="M${M + R} ${M + 1}H${W - M - R}" stroke="#fff" stroke-opacity=".06"/>`;
  return { defs, back, front, css };
}

export function iconBox(x, y, s, color) {
  const r = (sw, op, fill = "none", fo = "") => `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="12" fill="${fill}"${fo} stroke="${color}" stroke-width="${sw}" stroke-opacity="${op}"/>`;
  return `${r(6, .1, color, ` fill-opacity=".14"`)}${r(1.5, .85)}`;
}

export function neonBar(x, cy, w, color) {
  return `<rect x="${x - 2}" y="${cy - 4}" width="${w + 4}" height="8" rx="4" fill="${color}" fill-opacity=".18"/><rect x="${x}" y="${cy - 1}" width="${w}" height="2" rx="1" fill="${color}"/>`;
}

export function chevron(x, cy, color) {
  const p = (sw, op) => `<path d="M${f(x - 5)} ${f(cy - 6)}l6 6l-6 6" fill="none" stroke="${color}" stroke-opacity="${op}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
  return p(6, .16) + p(2, .95);
}
