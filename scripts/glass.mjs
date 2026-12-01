export const THEMES = {
  light: {
    field: "#dfe4fa", blobs: ["#5b8cff", "#a07bff", "#38d0ee", "#ff7ab8"], blobOp: .95,
    gridLine: "#ffffff", gridOp: .55, tint: "#ffffff", tintOp: .46, blur: 3, scale: 34, freq: "0.006 0.018", sat: 1.5,
    ink: "#0f1730", ink2: "#3a4562", muted: "#5b6582", line: "rgba(30,40,90,.14)", accent: "#3352d0", accent2: "#7a4fe0",
    inset: "rgba(255,255,255,.5)", insetLine: "rgba(255,255,255,.9)", surface: "#f3f5ff",
    figWeak: "rgba(51,82,208,.16)", rimHi: "#ffffff", rimLo: "#6b7fd6", shadow: "#1a2a7a",
    series: ["#3f6ff0", "#f0607f", "#14b29b", "#8a5cf6"], mark: "#ffffff"
  },
  dark: {
    field: "#060819", blobs: ["#2c56ff", "#7a3cff", "#00b2d6", "#ff3d8b"], blobOp: .9,
    gridLine: "#ffffff", gridOp: .1, tint: "#0a0e26", tintOp: .44, blur: 3, scale: 34, freq: "0.006 0.018", sat: 1.4,
    ink: "#eef1ff", ink2: "#b8c0de", muted: "#8b94b9", line: "rgba(255,255,255,.12)", accent: "#94b2ff", accent2: "#c49bff",
    inset: "rgba(4,6,22,.5)", insetLine: "rgba(255,255,255,.16)", surface: "#141a3a",
    figWeak: "rgba(148,178,255,.2)", rimHi: "#ffffff", rimLo: "#7d8cff", shadow: "#000000",
    series: ["#6f95ff", "#ff6f9a", "#2fd1b3", "#a98bff"], mark: "#0b1030"
  }
};

export const GAP = 8, R_OUT = 24, R_GLASS = R_OUT - GAP, R_IN = 10;

const f = n => +n.toFixed(1);

function field(W, H, t, id) {
  const R = Math.max(150, H * .9 + W * .1);
  const spots = [[.12, .15], [.5, 1], [.86, .1], [.35, .55]];
  const blobs = spots.map(([x, y], i) => `<circle class="o${i}" cx="${f(W * x)}" cy="${f(H * y)}" r="${f(R * (i === 3 ? .7 : 1))}" fill="url(#${id}b${i})"/>`).join("");
  let d = "";
  for (let x = 0; x <= W; x += 28) d += `M${x} 0V${H}`;
  for (let y = 0; y <= H; y += 28) d += `M0 ${y}H${W}`;
  const grid = `<path d="${d}" stroke="${t.gridLine}" stroke-opacity="${t.gridOp}" stroke-width=".8" fill="none"/>`;
  const defs = t.blobs.map((c, i) => `<radialGradient id="${id}b${i}"><stop offset="0" stop-color="${c}" stop-opacity="${t.blobOp}"/><stop offset=".55" stop-color="${c}" stop-opacity="${f(t.blobOp * .45)}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join("");
  const dx = W * .2, dy = H * .35;
  const css = `
.o0{animation:o0 11s ease-in-out infinite alternate}
.o1{animation:o1 14s ease-in-out infinite alternate}
.o2{animation:o2 9s ease-in-out infinite alternate}
.o3{animation:o3 16s ease-in-out infinite alternate}
@keyframes o0{50%{transform:translate(${f(dx)}px,${f(dy)}px)}100%{transform:translate(${f(dx * 1.6)}px,${f(-dy * .4)}px)}}
@keyframes o1{50%{transform:translate(${f(-dx * 1.2)}px,${f(-dy)}px)}100%{transform:translate(${f(dx * .8)}px,${f(-dy * .6)}px)}}
@keyframes o2{50%{transform:translate(${f(-dx * 1.4)}px,${f(dy * 1.2)}px)}100%{transform:translate(${f(-dx * .6)}px,${f(dy * .3)}px)}}
@keyframes o3{50%{transform:translate(${f(dx * 1.3)}px,${f(-dy * .8)}px)}100%{transform:translate(${f(-dx)}px,${f(dy * .7)}px)}}`;
  return { defs, blobs, grid, css };
}

export function glass(W, H, t, id = "g") {
  const m = GAP, R = R_OUT, r = R_GLASS;
  const iw = W - 2 * m, ih = H - 2 * m;
  const fl = field(W, H, t, id);
  const sheenW = Math.min(260, W * .35);
  const css = fl.css + `
.sheen{animation:sheen 7s cubic-bezier(.45,0,.2,1) 1s infinite}
@keyframes sheen{0%{transform:translateX(${f(-sheenW * 1.5)}px) skewX(-20deg)}45%,100%{transform:translateX(${W + sheenW}px) skewX(-20deg)}}`;
  const defs = `${fl.defs}
<clipPath id="${id}co"><rect width="${W}" height="${H}" rx="${R}"/></clipPath>
<clipPath id="${id}ci"><rect x="${m}" y="${m}" width="${iw}" height="${ih}" rx="${r}"/></clipPath>
<filter id="${id}rf" filterUnits="userSpaceOnUse" x="${m}" y="${m}" width="${iw}" height="${ih}" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="${t.freq}" numOctaves="2" seed="7" result="n"/>
<feGaussianBlur in="SourceGraphic" stdDeviation="${t.blur}" result="b"/>
<feDisplacementMap in="b" in2="n" scale="${t.scale}" xChannelSelector="R" yChannelSelector="G" result="d"/>
<feColorMatrix in="d" type="saturate" values="${t.sat}"/>
</filter>
<linearGradient id="${id}rim" x1="0" y1="0" x2="${f(H / W)}" y2="1"><stop offset="0" stop-color="${t.rimHi}" stop-opacity=".95"/><stop offset=".35" stop-color="${t.rimHi}" stop-opacity=".15"/><stop offset=".7" stop-color="${t.rimLo}" stop-opacity=".1"/><stop offset="1" stop-color="${t.rimLo}" stop-opacity=".7"/></linearGradient>
<linearGradient id="${id}hl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<linearGradient id="${id}sh" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
  const back = `<g clip-path="url(#${id}co)"><rect width="${W}" height="${H}" fill="${t.field}"/>${fl.blobs}${fl.grid}</g>
<rect x="${m + 1}" y="${m + 4}" width="${iw - 2}" height="${ih - 2}" rx="${r}" fill="${t.shadow}" fill-opacity=".16"/>
<g clip-path="url(#${id}ci)"><rect x="${m}" y="${m}" width="${iw}" height="${ih}" fill="${t.field}"/>${fl.blobs}<g filter="url(#${id}rf)">${fl.grid}</g><rect width="${W}" height="${H}" fill="${t.tint}" fill-opacity="${t.tintOp}"/>
<rect x="${m}" y="${m}" width="${iw}" height="${f(Math.min(ih * .5, 70))}" fill="url(#${id}hl)"/></g>`;
  const front = `<g clip-path="url(#${id}ci)"><rect class="sheen" x="0" y="-30" width="${f(sheenW)}" height="${H + 60}" fill="url(#${id}sh)"/></g>
<rect x="${m + .5}" y="${m + .5}" width="${iw - 1}" height="${ih - 1}" rx="${r}" fill="none" stroke="url(#${id}rim)" stroke-width="1.3"/>`;
  return { defs, back, front, css };
}
