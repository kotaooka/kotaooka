export const C = {
  night: "#070514",
  surface: "rgba(20,12,50,.62)",
  border: "rgba(255,255,255,.08)",
  text: "#f2eeff",
  muted: "#b3abd6",
  magenta: "#ff3dcb",
  cyan: "#3df5ff",
  violet: "#8c7bff",
  yellow: "#ffd23d",
  green: "#5bff9e"
};

export const M = 6, R = 14;

const f = n => +n.toFixed(1);

export function card(W, H, { surface = true, glow = 1, bare = false } = {}) {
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
<pattern id="gr" width="7" height="7" patternUnits="userSpaceOnUse"><rect x="1" y="2" width="1" height="1" fill="#fff" fill-opacity=".05"/><rect x="5" y="5" width="1" height="1" fill="#fff" fill-opacity=".04"/><rect x="4" y="0" width="1" height="1" fill="#000" fill-opacity=".12"/></pattern>`;
  const css = `
.b1{animation:b1 14s ease-in-out infinite alternate}
.b2{animation:b2 17s ease-in-out infinite alternate}
.b3{animation:b3 12s ease-in-out infinite alternate}
@keyframes b1{to{transform:translate(${dx}px,${dy}px)}}
@keyframes b2{to{transform:translate(${-dx}px,${dy}px)}}
@keyframes b3{to{transform:translate(${f(dx * .7)}px,${-dy}px)}}`;
  const back = `<g clip-path="url(#cc)"><rect x="${M}" y="${M}" width="${iw}" height="${ih}" fill="${C.night}"/>${shapes}${surface ? `<rect x="${M}" y="${M}" width="${iw}" height="${ih}" fill="${C.surface}"/>` : ""}<rect x="${M}" y="${M}" width="${iw}" height="${ih}" fill="url(#gr)"/></g>`;
  const front = `<rect x="${M + .5}" y="${M + .5}" width="${iw - 1}" height="${ih - 1}" rx="${R}" fill="none" stroke="${C.border}"/>
<path d="M${M + R} ${M + 1}H${W - M - R}" stroke="#fff" stroke-opacity=".06"/>`;
  if (bare) return { defs: "", back: "", front: "", css: "" };
  return { defs, back, front, css };
}

export function iconBox(x, y, s, color) {
  return `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="12" fill="${color}" fill-opacity=".24"/>`;
}

export function chevron(x, cy, color) {
  return `<path d="M${f(x - 5)} ${f(cy - 6)}l6 6l-6 6" fill="none" stroke="${color}" stroke-opacity=".6" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter"/>`;
}
