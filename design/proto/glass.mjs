export const VARIANTS = {
  A: {
    name: "オーロラのレンズ",
    light: {
      field: "#dfe4fa", blobs: ["#5b8cff", "#a07bff", "#38d0ee", "#ff7ab8"], blobOp: .95,
      gridLine: "#ffffff", gridOp: .55, tint: "#ffffff", tintOp: .46, blur: 3, scale: 34, freq: "0.006 0.018", sat: 1.5,
      ink: "#0f1730", ink2: "#3a4562", muted: "#5b6582", line: "rgba(30,40,90,.14)", accent: "#3352d0", accent2: "#7a4fe0",
      accentWeak: "rgba(51,82,208,.12)", inset: "rgba(255,255,255,.5)", insetLine: "rgba(255,255,255,.9)", surface: "#f3f5ff",
      figWeak: "rgba(51,82,208,.16)", grid: "rgba(51,82,208,.14)", rimHi: "#ffffff", rimLo: "#6b7fd6", shadow: "#1a2a7a",
      series: ["#3f6ff0", "#f0607f", "#14b29b", "#8a5cf6"], mark: "#ffffff"
    },
    dark: {
      field: "#060819", blobs: ["#2c56ff", "#7a3cff", "#00b2d6", "#ff3d8b"], blobOp: .9,
      gridLine: "#ffffff", gridOp: .1, tint: "#0a0e26", tintOp: .44, blur: 3, scale: 34, freq: "0.006 0.018", sat: 1.4,
      ink: "#eef1ff", ink2: "#b8c0de", muted: "#8b94b9", line: "rgba(255,255,255,.12)", accent: "#94b2ff", accent2: "#c49bff",
      accentWeak: "rgba(148,178,255,.16)", inset: "rgba(4,6,22,.5)", insetLine: "rgba(255,255,255,.16)", surface: "#141a3a",
      figWeak: "rgba(148,178,255,.2)", grid: "rgba(255,255,255,.08)", rimHi: "#ffffff", rimLo: "#7d8cff", shadow: "#000000",
      series: ["#6f95ff", "#ff6f9a", "#2fd1b3", "#a98bff"], mark: "#0b1030"
    }
  },
  B: {
    name: "検査光のスモークガラス",
    light: {
      field: "#d6dce1", lights: ["#00a6d6", "#ff9900"], lightOp: .75,
      gridLine: "#0f3a4f", gridOp: .14, tint: "#f5f8fa", tintOp: .6, blur: 7, scale: 12, freq: "0.02 0.02", sat: 1.2,
      ink: "#0c1820", ink2: "#3a4a55", muted: "#5d6e7a", line: "rgba(10,50,70,.16)", accent: "#00739f", accent2: "#00739f",
      accentWeak: "rgba(0,115,159,.11)", inset: "rgba(220,228,233,.7)", insetLine: "rgba(0,115,159,.35)", surface: "#eef2f4",
      figWeak: "rgba(0,115,159,.16)", grid: "rgba(0,80,110,.13)", rimHi: "#ffffff", rimLo: "#00739f", shadow: "#0b2530",
      series: ["#0089c2", "#dd7f00", "#2e9e52", "#7b4fd0"], mark: "#ffffff", laser: "#00b8ea"
    },
    dark: {
      field: "#090c0f", lights: ["#00c8ff", "#ffa51a"], lightOp: .7,
      gridLine: "#7fd8f5", gridOp: .1, tint: "#0b1115", tintOp: .6, blur: 7, scale: 12, freq: "0.02 0.02", sat: 1.3,
      ink: "#e7f1f5", ink2: "#a3b2bb", muted: "#71858f", line: "rgba(140,210,235,.14)", accent: "#43d8ff", accent2: "#43d8ff",
      accentWeak: "rgba(67,216,255,.12)", inset: "rgba(3,6,8,.55)", insetLine: "rgba(67,216,255,.3)", surface: "#0f171c",
      figWeak: "rgba(67,216,255,.18)", grid: "rgba(120,200,230,.1)", rimHi: "#bff3ff", rimLo: "#43d8ff", shadow: "#000000",
      series: ["#43d8ff", "#ffb347", "#7ee08a", "#c28bff"], mark: "#071015", laser: "#7cecff"
    }
  },
  C: {
    name: "陽極酸化チタンの干渉色",
    light: {
      field: "#e6e7ee", irid: ["#f2bf45", "#ea5a9e", "#5a7cf5", "#28c2b2", "#f2bf45"], ribbonOp: .6,
      gridLine: "#ffffff", gridOp: 0, tint: "#ffffff", tintOp: .42, blur: 9, scale: 26, freq: "0.004 0.03", sat: 1.3,
      ink: "#15161d", ink2: "#43465a", muted: "#676b80", line: "rgba(30,30,60,.13)", accent: "#5446d8", accent2: "#c9408a",
      accentWeak: "rgba(84,70,216,.11)", inset: "rgba(255,255,255,.55)", insetLine: "rgba(255,255,255,.95)", surface: "#f4f4f9",
      figWeak: "rgba(84,70,216,.15)", grid: "rgba(84,70,216,.12)", rimHi: "#ffffff", rimLo: "#8a7cf0", shadow: "#2a2050",
      series: ["#5a7cf5", "#e2508f", "#1fae9f", "#d99a17"], mark: "#ffffff"
    },
    dark: {
      field: "#0f1015", irid: ["#e7b23a", "#e2468f", "#4b6cf0", "#1fb8a8", "#e7b23a"], ribbonOp: .6,
      gridLine: "#ffffff", gridOp: 0, tint: "#121319", tintOp: .5, blur: 9, scale: 26, freq: "0.004 0.03", sat: 1.3,
      ink: "#f3f3f8", ink2: "#babdcc", muted: "#8a8ea3", line: "rgba(255,255,255,.12)", accent: "#ab9dff", accent2: "#ff8cc4",
      accentWeak: "rgba(171,157,255,.15)", inset: "rgba(6,6,10,.5)", insetLine: "rgba(255,255,255,.16)", surface: "#1a1b24",
      figWeak: "rgba(171,157,255,.2)", grid: "rgba(255,255,255,.07)", rimHi: "#ffffff", rimLo: "#ab9dff", shadow: "#000000",
      series: ["#7c98ff", "#ff74ad", "#2fd1bf", "#f0be4a"], mark: "#121319"
    }
  }
};

const f = n => +n.toFixed(1);

function fieldA(W, H, t, id) {
  const R = Math.max(150, H * .9 + W * .1);
  const spots = [[.12, .15], [.5, 1], [.86, .1], [.35, .55]];
  let s = "";
  spots.forEach(([x, y], i) => {
    s += `<circle class="o${i}" cx="${f(W * x)}" cy="${f(H * y)}" r="${f(R * (i === 3 ? .7 : 1))}" fill="url(#${id}b${i})"/>`;
  });
  let d = "";
  for (let x = 0; x <= W; x += 28) d += `M${x} 0V${H}`;
  for (let y = 0; y <= H; y += 28) d += `M0 ${y}H${W}`;
  s += `<path d="${d}" stroke="${t.gridLine}" stroke-opacity="${t.gridOp}" stroke-width=".8" fill="none"/>`;
  const defs = t.blobs.map((c, i) => `<radialGradient id="${id}b${i}"><stop offset="0" stop-color="${c}" stop-opacity="${t.blobOp}"/><stop offset=".55" stop-color="${c}" stop-opacity="${t.blobOp * .45}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join("");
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
  return { defs, shapes: s, css };
}

function fieldB(W, H, t, id) {
  let d = "";
  for (let x = 0; x <= W; x += 14) d += `M${x} 0V${H}`;
  for (let y = 0; y <= H; y += 14) d += `M0 ${y}H${W}`;
  const bw = Math.max(140, W * .2);
  let s = `<path d="${d}" stroke="${t.gridLine}" stroke-opacity="${t.gridOp}" stroke-width=".7" fill="none"/>`;
  s += `<rect class="l0" x="${f(-bw)}" y="0" width="${f(bw)}" height="${H}" fill="url(#${id}l0)"/>`;
  s += `<rect class="l1" x="${f(-bw)}" y="0" width="${f(bw * 1.4)}" height="${H}" fill="url(#${id}l1)"/>`;
  s += `<g class="scan"><rect x="-14" y="0" width="28" height="${H}" fill="url(#${id}sg)"/><rect x="-1" y="0" width="2" height="${H}" fill="${t.laser}"/></g>`;
  const defs = t.lights.map((c, i) => `<linearGradient id="${id}l${i}" x1="0" x2="1"><stop offset="0" stop-color="${c}" stop-opacity="0"/><stop offset=".5" stop-color="${c}" stop-opacity="${t.lightOp}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`).join("")
    + `<linearGradient id="${id}sg" x1="0" x2="1"><stop offset="0" stop-color="${t.laser}" stop-opacity="0"/><stop offset=".5" stop-color="${t.laser}" stop-opacity=".55"/><stop offset="1" stop-color="${t.laser}" stop-opacity="0"/></linearGradient>`;
  const span = W + bw * 1.5;
  const css = `
.l0{animation:lx 6.5s cubic-bezier(.65,0,.35,1) infinite alternate}
.l1{animation:lx 8.5s cubic-bezier(.65,0,.35,1) -4s infinite alternate-reverse}
.scan{animation:scan 4.2s cubic-bezier(.45,0,.2,1) infinite}
@keyframes lx{to{transform:translateX(${f(span)}px)}}
@keyframes scan{0%{transform:translateX(-20px)}70%,100%{transform:translateX(${W + 20}px)}}`;
  return { defs, shapes: s, css };
}

function fieldC(W, H, t, id) {
  const P = 300;
  const wave = (y0, amp, ph) => {
    let d = "";
    for (let x = -P; x <= W + P * 2; x += 10) {
      const y = y0 + amp * Math.sin((x / P) * Math.PI * 2 + ph);
      d += `${d ? "L" : "M"}${x} ${f(y)}`;
    }
    return d;
  };
  const rib = [
    [H * .3, H * .28, 0, Math.max(38, H * .32), "r0"],
    [H * .72, H * .22, 2.1, Math.max(26, H * .22), "r1"],
    [H * .5, H * .4, 4.0, Math.max(52, H * .42), "r2"]
  ];
  let s = `<rect width="${W}" height="${H}" fill="url(#${id}ib)"/>` + rib.map(([y, a, p, w, c]) => `<path class="${c}" d="${wave(y, a, p)}" fill="none" stroke="url(#${id}ir)" stroke-width="${f(w)}" stroke-linecap="round" stroke-opacity="${t.ribbonOp}"/>`).join("");
  const stops = t.irid.map((c, i) => `<stop offset="${(i / (t.irid.length - 1)).toFixed(2)}" stop-color="${c}"/>`).join("");
  const defs = `<linearGradient id="${id}ib" x1="0" y1="0" x2="1" y2="1">${t.irid.map((c, i) => `<stop offset="${(i / (t.irid.length - 1)).toFixed(2)}" stop-color="${c}" stop-opacity=".32"/>`).join("")}</linearGradient><linearGradient id="${id}ir" gradientUnits="userSpaceOnUse" x1="${-P}" y1="0" x2="${W * .9}" y2="${H}" spreadMethod="reflect">${stops}</linearGradient>`;
  const css = `
.r0{animation:rw 9s linear infinite}
.r1{animation:rw 6.5s linear infinite reverse}
.r2{animation:rw 12s linear infinite}
@keyframes rw{to{transform:translateX(${-P}px)}}`;
  return { defs, shapes: s, css };
}

export function glass(variant, W, H, t, id = "g") {
  const m = 8, R = 24, r = 16;
  const iw = W - 2 * m, ih = H - 2 * m;
  const fld = (variant === "A" ? fieldA : variant === "B" ? fieldB : fieldC)(W, H, t, id);
  const sheenW = Math.min(260, W * .35);
  let css = fld.css + `
.sheen{animation:sheen 7s cubic-bezier(.45,0,.2,1) 1s infinite}
@keyframes sheen{0%{transform:translateX(${f(-sheenW * 1.5)}px) skewX(-20deg)}45%,100%{transform:translateX(${W + sheenW}px) skewX(-20deg)}}`;
  let rimExtra = "", rimDefs = "";
  if (variant === "C") {
    const stops = t.irid.map((c, i) => `<stop offset="${(i / (t.irid.length - 1)).toFixed(2)}" stop-color="${c}"/>`).join("");
    const big = Math.hypot(W, H);
    rimDefs = `<linearGradient id="${id}rg" x1="0" x2="1">${stops}</linearGradient>
<mask id="${id}rm"><rect x="${m + .9}" y="${m + .9}" width="${iw - 1.8}" height="${ih - 1.8}" rx="${r}" fill="none" stroke="#fff" stroke-width="1.8"/></mask>`;
    rimExtra = `<g mask="url(#${id}rm)"><g class="spin" style="transform-origin:${W / 2}px ${H / 2}px"><rect x="${f(W / 2 - big / 2)}" y="${f(H / 2 - big / 2)}" width="${f(big)}" height="${f(big)}" fill="url(#${id}rg)"/></g></g>`;
    css += `
.spin{animation:spin 6s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}`;
  }
  if (variant === "B") {
    const k = 12, c = t.accent;
    const corner = (x, y, sx, sy) => `<path d="M${x} ${y + sy * k}V${y}H${x + sx * k}" fill="none" stroke="${c}" stroke-width="1.6"/>`;
    rimExtra = corner(m + 5, m + 5, 1, 1) + corner(W - m - 5, m + 5, -1, 1) + corner(m + 5, H - m - 5, 1, -1) + corner(W - m - 5, H - m - 5, -1, -1);
  }
  const defs = `${fld.defs}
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
<linearGradient id="${id}sh" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
${rimDefs}`;
  const back = `<g clip-path="url(#${id}co)"><rect width="${W}" height="${H}" fill="${t.field}"/>${fld.shapes}</g>
<rect x="${m + 1}" y="${m + 4}" width="${iw - 2}" height="${ih - 2}" rx="${r}" fill="${t.shadow}" fill-opacity=".16"/>
<g clip-path="url(#${id}ci)"><g filter="url(#${id}rf)">${fld.shapes}</g><rect width="${W}" height="${H}" fill="${t.tint}" fill-opacity="${t.tintOp}"/>
<rect x="${m}" y="${m}" width="${iw}" height="${Math.min(ih * .5, 70)}" fill="url(#${id}hl)"/></g>`;
  const front = `<g clip-path="url(#${id}ci)"><rect class="sheen" x="0" y="-30" width="${f(sheenW)}" height="${H + 60}" fill="url(#${id}sh)"/></g>
<rect x="${m + .5}" y="${m + .5}" width="${iw - 1}" height="${ih - 1}" rx="${r}" fill="none" stroke="url(#${id}rim)" stroke-width="1.3"/>
${rimExtra}`;
  return { defs, back, front, css, m };
}
