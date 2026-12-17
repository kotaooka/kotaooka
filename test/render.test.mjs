import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, readFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const run = promisify(execFile);
const script = fileURLToPath(new URL("../scripts/render.mjs", import.meta.url));

const portalHtml = `<p class="lead">品質管理のための計算ツール</p><script>
const groups = { calc: { title: "計算" }, drill: { title: "問題集" } };
const tools = [
  { name: "工程能力解析", desc: "Cp と Cpk を計算", repo: "https://github.com/kotaooka/cpk-calc", open: "https://kotaooka.github.io/cpk-calc/", section: "calc", std: ["JIS Z 9020"], fig: "f1" },
  { name: "QC2級ドリル", desc: "問題集", repo: "https://github.com/kotaooka/qc-drill", open: "https://kotaooka.github.io/qc-drill/", section: "drill", std: [], fig: "f1" }
];
const figs = { f1() { return '<rect x="10" y="10" width="40" height="20" fill="currentColor"/><circle cx="80" cy="40" r="10" fill="var(--panel)" stroke="var(--fig-weak)"/>'; } };
// ===== 表示テーマ
</script>`;

const NOW = "2026-12-01T09:00:00Z";
const day = n => new Date(Date.parse(NOW) - n * 86400e3).toISOString();

function makeData({ repos = 3, weekly = true, longName = false } = {}) {
  const list = [{ name: "qc-workbench", createdAt: day(400), language: "HTML", description: "", url: "https://github.com/kotaooka/qc-workbench" }];
  for (let i = 0; i < repos; i++) {
    const name = longName && i === 0 ? "a-very-long-" + "repository-name-".repeat(6) + "keeps-going-and-going-for-testing" : `tool-${i}`;
    list.push({ name, createdAt: day(10 + i), language: i % 2 ? "Kotlin" : "JavaScript", description: longName ? "とても長い説明文です。".repeat(12) : `説明 ${i}`, url: `https://github.com/kotaooka/${name}` });
  }
  list.push({ name: "cpk-calc", createdAt: day(300), language: "HTML", description: "", url: "https://github.com/kotaooka/cpk-calc" });
  const commits = [];
  if (weekly) for (let i = 0; i < 60; i++) commits.push({ repo: list[1 + (i % repos)]?.name || "cpk-calc", date: day(i), message: longName ? "x".repeat(200) : `commit ${i}` });
  commits.push({ repo: "cpk-calc", date: day(200), message: "古いコミット" });
  return {
    generatedAt: NOW,
    repos: list.map(r => ({ archived: false, pushedAt: NOW, homepage: "", ...r })),
    languages: { a: { JavaScript: 50, HTML: 30, Python: 10, Kotlin: 6, CSS: 3, Shell: 1 } },
    commits,
    portalHtml
  };
}

async function render(data, config = {}) {
  const dir = await mkdtemp(join(tmpdir(), "profile-"));
  await writeFile(join(dir, "data.json"), JSON.stringify(data));
  const cfg = { owner: "kotaooka", portal: "https://kotaooka.github.io/qc-workbench/", linksPage: "https://kotaooka.github.io/links/", recentCount: 3, recentExclude: [], historyRows: 6, support: "https://buymeacoffee.com/kotaooka", ...config };
  await writeFile(join(dir, "profile.config.json"), JSON.stringify(cfg));
  await run(process.execPath, [script], { env: { ...process.env, PROFILE_DIR: dir } });
  const md = await readFile(join(dir, "README.md"), "utf8");
  const names = await readdir(join(dir, "assets"));
  const svgs = Object.fromEntries(await Promise.all(names.map(async n => [n, await readFile(join(dir, "assets", n), "utf8")])));
  return { md, svgs };
}

const widthsOf = (md, prefix) => [...md.matchAll(new RegExp(`assets/${prefix}-[^"]+\\.svg\\?v=\\w+" width="([\\d.]+%)"`, "g"))].map(m => m[1]);
const texts = s => [...s.matchAll(/data-text="([^"]*)"/g)].map(m => m[1]);

test("並び順：リンク集、Works（QC Workbench と固定）、Latest、リポジトリ、Activity、Recently、支援リンク", async () => {
  const { md } = await render(makeData(), { pinned: ["tool-2"] });
  const order = ["https://kotaooka.github.io/links/", "assets/works.svg", "assets/tile-qc-workbench-", "assets/tile-tool-2-", "assets/latest.svg", "assets/tile-tool-0-", "assets/repos.svg", "assets/activity.svg", "assets/recently.svg", "buymeacoffee"].map(k => md.indexOf(k));
  assert.ok(order.every(i => i >= 0), `欠けている部品がある: ${order}`);
  assert.deepEqual([...order].sort((a, b) => a - b), order);
});

test("Works・Latest・リポジトリは段落を分ける（群のあいだに間隔をあける）", async () => {
  const { md } = await render(makeData(), { pinned: ["tool-2"] });
  const groups = [...md.matchAll(/<p>(.*?)<\/p>/g)].map(m => m[1]);
  const at = k => groups.findIndex(g => g.includes(k));
  assert.equal(at("works.svg"), at("tile-qc-workbench-"));
  assert.equal(at("works.svg"), at("tile-tool-2-"));
  assert.equal(at("latest.svg"), at("tile-tool-0-"));
  assert.equal(new Set([at("works.svg"), at("latest.svg"), at("repos.svg")]).size, 3);
});
test("ダークだけ：明暗の出し分けをせず、画像は 1 種類", async () => {
  const { md, svgs } = await render(makeData());
  assert.doesNotMatch(md, /prefers-color-scheme|<picture>/);
  assert.ok(!Object.keys(svgs).some(n => /-(light|dark)\.svg$/.test(n)));
});

test("見出しは英語", async () => {
  const { svgs } = await render(makeData());
  assert.ok(texts(svgs["works.svg"]).includes("Works"));
  assert.ok(texts(svgs["activity.svg"]).includes("Activity"));
  assert.ok(texts(svgs["recently.svg"]).includes("Recently"));
  assert.ok(texts(svgs["repos.svg"]).includes("Repositories"));
});

test("名前のカード（ヒーロー）は出さない", async () => {
  const { md, svgs } = await render(makeData());
  assert.doesNotMatch(md, /hero/);
  assert.ok(!svgs["hero.svg"]);
});

test("リンク集のカードはいちばん上。設定に無ければ出さない", async () => {
  const a = await render(makeData());
  assert.match(a.md, /-->\n\n<a href="https:\/\/kotaooka\.github\.io\/links\/"><img src="\.\/assets\/links\.svg/);
  const b = await render(makeData(), { linksPage: undefined });
  assert.doesNotMatch(b.md, /links\.svg/);
  assert.ok(!b.svgs["links.svg"]);
});

test("Works：1 件目は横幅いっぱい、残りは 2 列、端数は横幅いっぱい（QC Workbench を先頭に含む）", async () => {
  for (const [pins, want] of [[[], ["100%"]], [["tool-0"], ["100%", "100%"]], [["tool-0", "tool-1"], ["100%", "50%", "50%"]], [["tool-0", "tool-1", "tool-2"], ["100%", "50%", "50%", "100%"]]]) {
    const { md } = await render(makeData({ repos: 4 }), { recentCount: 0, pinned: pins });
    assert.deepEqual(widthsOf(md, "tile"), want, `pinned ${pins.length}`);
    assert.match(md, /tile-qc-workbench-840\.svg/);
  }
});

test("QC Workbench のカードは名前を省略せず、URL を出さない", async () => {
  const { svgs } = await render(makeData({ repos: 4 }), { recentCount: 0, pinned: ["tool-0", "tool-1"] });
  const shown = texts(svgs["tile-qc-workbench-840.svg"]);
  assert.ok(shown.includes("QC Workbench"), shown.join(" / "));
  assert.ok(!shown.some(t => t.includes("github.io")), shown.join(" / "));
});

test("狭い画面では、横幅いっぱいのカードに名前と説明を出し、スマホの幅と半分の幅のカードは名前だけにする", async () => {
  const { svgs } = await render(makeData({ repos: 4 }), { recentCount: 0, pinned: ["tool-0", "tool-1"] });
  const narrow = n => texts(svgs[n].split('<g class="n">')[1]);
  const lead = texts(svgs["tile-qc-workbench-840.svg"].split('<g class="n">')[0]).at(-1);
  const [mid, phone] = svgs["tile-qc-workbench-840.svg"].split('<g class="n">')[1].split('<g class="p">').map(texts);
  assert.equal(mid[0], "QC Workbench");
  assert.equal(mid.slice(1).join(""), lead);
  assert.deepEqual(phone, ["QC Workbench"]);
  assert.match(svgs["tile-qc-workbench-840.svg"], /\.p\{display:none\}\n@media \(max-width: 420px\)\{\.m\{display:none\}\.p\{display:inline\}\}/);
  assert.deepEqual(narrow("tile-tool-0-412.svg"), ["tool-0"]);
});

test("Latest：2 列、端数は横幅いっぱい。0 件なら見出しごと出さない", async () => {
  for (const [n, want] of [[1, ["100%"]], [2, ["50%", "50%"]], [3, ["50%", "50%", "100%"]]]) {
    const { md } = await render(makeData({ repos: 4 }), { recentCount: n });
    assert.deepEqual(widthsOf(md, "tile").slice(1), want, `recentCount ${n}`);
  }
  const { md, svgs } = await render(makeData({ repos: 4 }), { recentCount: 0 });
  assert.doesNotMatch(md, /latest\.svg/);
  assert.ok(!svgs["latest.svg"]);
});
test("2 列のタイルは間に空白を入れず並べる（入れると折り返す）", async () => {
  const { md } = await render(makeData());
  assert.doesNotMatch(md, /<\/a>\s+<a href="[^"]+"><img src="\.\/assets\/tile-/);
});

test("タイルのファイル名に幅を入れる（位置が入れ替わっても古い形の画像が混ざらない）", async () => {
  const { md, svgs } = await render(makeData({ repos: 3 }), { recentCount: 3 });
  const names = [...md.matchAll(/assets\/(tile-[^"?]+)\.svg/g)].map(m => m[1]);
  assert.deepEqual(names.map(n => n.match(/-(\d+)$/)[1]), ["840", "412", "412", "840"]);
  for (const n of names) assert.ok(svgs[`${n}.svg`], n);
});
test("どの画像も読み上げ用の名前を持ち、動きを減らす設定で止まり、SMIL を使わない", async () => {
  const { svgs } = await render(makeData());
  for (const [n, s] of Object.entries(svgs)) {
    assert.match(s, /role="img" aria-label="[^"]+"/, n);
    assert.match(s, /@media \(prefers-reduced-motion: reduce\)\{\*\{animation:none!important\}\}/, n);
    assert.doesNotMatch(s, /<animate|<set /, n);
  }
});

test("文字の出てくる動きで透明にしない（動きが始まらない環境で文字が消えないように）", async () => {
  const { svgs } = await render(makeData());
  for (const [n, s] of Object.entries(svgs)) assert.doesNotMatch(s, /@keyframes in\{from\{[^}]*opacity/, n);
});

test("字体の線は、使った文字の分だけ定義し、参照先が必ずある", async () => {
  const { svgs } = await render(makeData());
  for (const [n, s] of Object.entries(svgs)) {
    const defined = new Set([...s.matchAll(/<path id="([^"]+)"/g)].map(m => m[1]));
    const used = new Set([...s.matchAll(/<use href="#([^"]+)"/g)].map(m => m[1]));
    for (const u of used) assert.ok(defined.has(u) || /^g\d$/.test(u), `${n}: #${u}`);
  }
});

test("直近 12 週のコミットが 0 件でも数値が壊れない", async () => {
  const { svgs } = await render(makeData({ weekly: false }));
  for (const [n, s] of Object.entries(svgs)) assert.doesNotMatch(s, /NaN|Infinity|undefined/, n);
});

test("長い名前・説明・コミットの文は「…」で切る", async () => {
  const { svgs } = await render(makeData({ longName: true }));
  const tile = Object.entries(svgs).find(([n]) => n.startsWith("tile-a-very-long"))[1];
  const t = texts(tile);
  assert.ok(t.some(x => x.startsWith("a-very-long") && x.endsWith("…")), t.join(" | "));
  assert.ok(!t.some(x => x.includes("keeps-going-and-going-for-testing")));
  assert.ok(texts(svgs["recently.svg"]).some(x => /^x{20,}…$/.test(x)));
});

test("端末の字体で描く文字（和文など）は 12px 以上（スマホ用の大きな字は別）", async () => {
  const { svgs } = await render(makeData());
  for (const [n, s] of Object.entries(svgs)) {
    for (const m of s.matchAll(/<text [^>]*font-size="([\d.]+)"/g)) assert.ok(+m[1] >= 12, `${n}: ${m[1]}px`);
    for (const m of s.matchAll(/scale\(([\d.]+)\)/g)) assert.ok(+m[1] * 1000 >= 12 - 1e-9, `${n}: ${+m[1] * 1000}px`);
  }
});

test("言語も図も無いリポジトリは、意味の無い文字ではなく記号を出す", async () => {
  const data = makeData({ repos: 1 });
  data.repos[1].language = null;
  const { svgs } = await render(data, { recentCount: 1 });
  const t = texts(svgs["tile-tool-0-840.svg"]);
  assert.ok(t.includes("&lt;/&gt;"), t.join(","));
});

test("XML で使えない文字（制御文字など）が入っても画像が壊れない", async () => {
  const data = makeData({ repos: 2 });
  data.commits[0].message = "a\bb\u0001c￿d\te";
  data.repos[1].description = "説明\u0007です";
  const { md, svgs } = await render(data, { recentCount: 2 });
  for (const [n, s] of Object.entries({ ...svgs, "README.md": md })) {
    assert.doesNotMatch(s, /[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/, n);
  }
  assert.ok(texts(svgs["recently.svg"]).includes("abcd e"));
});

const LINKS = [
  { label: "X", text: "@kotaooka", url: "https://x.com/kotaooka" },
  { label: "Linktree", text: "linktr.ee/kotaooka", url: "https://linktr.ee/kotaooka" }
];

test("連絡先のリンクを設定に書けば 2 つずつ空白なしで並び、3 つ目は横幅いっぱい", async () => {
  const { md, svgs } = await render(makeData(), { links: [...LINKS, { label: "Blog", text: "example.com", url: "https://example.com/" }] });
  assert.deepEqual(widthsOf(md, "link"), ["50%", "50%", "100%"]);
  assert.doesNotMatch(md, /<\/a>\s+<a href="https:\/\/linktr/);
  assert.ok(texts(svgs["link-x.svg"]).includes("@kotaooka"));
});

test("連絡先のリンクが無ければ、その段を出さない", async () => {
  const { md, svgs } = await render(makeData());
  assert.doesNotMatch(md, /assets\/link-/);
  assert.ok(!Object.keys(svgs).some(n => n.startsWith("link-")));
});

test("リポジトリの帯は件数を出し、一覧へリンクする", async () => {
  const data = makeData({ repos: 4 });
  const { md, svgs } = await render(data);
  assert.match(md, /<a href="https:\/\/github\.com\/kotaooka\?tab=repositories"><img src="\.\/assets\/repos\.svg/);
  assert.ok(texts(svgs["repos.svg"]).includes(`${data.repos.length} public repositories`));
});

test("支援リンクの文言は DESIGN.md のまま", async () => {
  const { md } = await render(makeData());
  assert.match(md, /☕ 開発を応援する（Buy Me a Coffee）/);
});

test("pinned のリポジトリは作成日に関係なく QC Workbench の次に出て、指定の URL へリンクする", async () => {
  const data = makeData({ repos: 4 });
  data.repos.push({ name: "old-site", createdAt: day(500), language: "JavaScript", description: "古いサイト", url: "https://github.com/kotaooka/old-site", homepage: "", archived: false, pushedAt: NOW });
  const { md, svgs } = await render(data, { recentCount: 2, pinned: [{ repo: "old-site", url: "https://kotaooka.github.io/old-site/" }, "missing-repo"] });
  const tiles = [...md.matchAll(/<a href="([^"]+)"><img src="\.\/assets\/tile-([a-z0-9-]+)-(\d+)\.svg/g)].map(m => [m[1], m[2], m[3]]);
  assert.deepEqual(tiles, [
    ["https://kotaooka.github.io/qc-workbench/", "qc-workbench", "840"],
    ["https://kotaooka.github.io/old-site/", "old-site", "840"],
    ["https://github.com/kotaooka/tool-0", "tool-0", "412"],
    ["https://github.com/kotaooka/tool-1", "tool-1", "412"]
  ]);
  assert.ok(svgs["tile-old-site-840.svg"]);
});
test("pinned に入れたリポジトリは Latest の側で重ねて出さない", async () => {
  const { md } = await render(makeData({ repos: 3 }), { recentCount: 3, pinned: ["tool-1"] });
  const keys = [...md.matchAll(/assets\/tile-([a-z0-9-]+)-\d+\.svg/g)].map(m => m[1]);
  assert.deepEqual(keys, ["qc-workbench", "tool-1", "tool-0", "tool-2", "cpk-calc"]);
});