import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, readFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);
const script = new URL("../scripts/render.mjs", import.meta.url).pathname;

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
  const list = [{ name: "kotaooka.github.io", createdAt: day(400), language: "HTML", description: "", url: "https://github.com/kotaooka/kotaooka.github.io" }];
  for (let i = 0; i < repos; i++) {
    const name = longName && i === 0 ? "a-very-long-repository-name-that-keeps-going-and-going-for-testing" : `tool-${i}`;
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
  const cfg = { owner: "kotaooka", portal: "https://kotaooka.github.io/", recentCount: 3, recentExclude: [], historyRows: 6, support: "https://buymeacoffee.com/kotaooka", ...config };
  await writeFile(join(dir, "profile.config.json"), JSON.stringify(cfg));
  await run(process.execPath, [script], { env: { ...process.env, PROFILE_DIR: dir } });
  const md = await readFile(join(dir, "README.md"), "utf8");
  const names = await readdir(join(dir, "assets"));
  const svgs = Object.fromEntries(await Promise.all(names.map(async n => [n, await readFile(join(dir, "assets", n), "utf8")])));
  return { md, svgs };
}

const tileWidths = md => [...md.matchAll(/assets\/tile-[^"]+-light\.svg\?v=\w+" width="([\d.]+%)"/g)].map(m => m[1]);

test("並び順：ヒーロー、作ったもの、QC Workbench の帯、活動の記録、最近の更新、支援リンク", async () => {
  const { md } = await render(makeData());
  const order = ["hero-light", "### 作ったもの", "tile-", "qc-light", "stats-light", "history-light", "buymeacoffee"].map(k => md.indexOf(k));
  assert.ok(order.every(i => i >= 0), `欠けている部品がある: ${order}`);
  assert.deepEqual([...order].sort((a, b) => a - b), order);
});

test("作ったもの：1 件目は横幅いっぱい、残りは 2 列、端数は横幅いっぱい", async () => {
  for (const [n, want] of [[1, ["100%"]], [2, ["100%", "100%"]], [3, ["100%", "50%", "50%"]], [4, ["100%", "50%", "50%", "100%"]]]) {
    const { md } = await render(makeData({ repos: 4 }), { recentCount: n });
    assert.deepEqual(tileWidths(md), want, `recentCount ${n}`);
  }
});

test("2 列のタイルは間に空白を入れず並べる（入れると折り返す）", async () => {
  const { md } = await render(makeData());
  assert.doesNotMatch(md, /<\/a>\s+<a href="[^"]+"><picture><source[^>]+tile-/);
});

test("明暗の画像がそろっている", async () => {
  const { svgs } = await render(makeData());
  const light = Object.keys(svgs).filter(n => n.endsWith("-light.svg")).map(n => n.replace("-light", ""));
  const dark = Object.keys(svgs).filter(n => n.endsWith("-dark.svg")).map(n => n.replace("-dark", ""));
  assert.deepEqual(light.sort(), dark.sort());
  assert.ok(light.includes("hero.svg") && light.includes("qc.svg") && light.includes("stats.svg") && light.includes("history.svg"));
});

test("どの画像も読み上げ用の名前を持ち、動きを減らす設定で止まり、SMIL を使わない", async () => {
  const { svgs } = await render(makeData());
  for (const [n, s] of Object.entries(svgs)) {
    assert.match(s, /role="img" aria-label="[^"]+"/, n);
    assert.match(s, /prefers-reduced-motion: reduce/, n);
    assert.doesNotMatch(s, /<animate|<set /, n);
  }
});

test("直近 12 週のコミットが 0 件でも数値が壊れない", async () => {
  const { svgs } = await render(makeData({ weekly: false }));
  for (const [n, s] of Object.entries(svgs)) assert.doesNotMatch(s, /NaN|Infinity|undefined/, n);
});

test("長い名前・説明・コミットの文は「…」で切る", async () => {
  const { svgs } = await render(makeData({ longName: true }));
  const tile = Object.entries(svgs).find(([n]) => n.startsWith("tile-a-very-long") && n.endsWith("-light.svg"))[1];
  assert.match(tile, /font-weight="700"[^>]*>a-very-long[^<]*…<\/text>/);
  assert.doesNotMatch(tile, /keeps-going-and-going-for-testing<\/text>/);
  assert.match(svgs["history-light.svg"], /x{20,}…/);
});

test("文字は 12px 以上（スマホ用の大きな字は別）", async () => {
  const { svgs } = await render(makeData());
  for (const [n, s] of Object.entries(svgs)) {
    for (const m of s.matchAll(/font-size="([\d.]+)"/g)) assert.ok(+m[1] >= 12, `${n}: ${m[1]}px`);
  }
});

test("言語も図も無いリポジトリは、意味の無い文字ではなく記号を出す", async () => {
  const data = makeData({ repos: 1 });
  data.repos[1].language = null;
  const { svgs } = await render(data, { recentCount: 1 });
  const tile = svgs["tile-tool-0-840-light.svg"];
  assert.match(tile, />&lt;\/&gt;</);
  assert.doesNotMatch(tile, />re</);
});

test("動きを減らす設定のときは、斜めの光の帯を出さない", async () => {
  const { svgs } = await render(makeData());
  for (const [n, s] of Object.entries(svgs)) {
    const reduce = s.match(/@media \(prefers-reduced-motion: reduce\)\{([^\n]*)\}/)[1];
    assert.match(reduce, /\.sheen\{display:none\}/, n);
  }
});

test("XML で使えない文字（制御文字など）が入っても画像が壊れない", async () => {
  const data = makeData({ repos: 2 });
  data.commits[0].message = "a\bb\u0001c￿d\te";
  data.repos[1].description = "説明\u0007です";
  const { md, svgs } = await render(data, { recentCount: 2 });
  for (const [n, s] of Object.entries({ ...svgs, "README.md": md })) {
    assert.doesNotMatch(s, /[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/, n);
  }
  assert.match(svgs["history-light.svg"], />abcd e</);
});

const LINKS = [
  { label: "X", text: "@kotaooka", url: "https://x.com/kotaooka" },
  { label: "Linktree", text: "linktr.ee/kotaooka", url: "https://linktr.ee/kotaooka" }
];

test("連絡先のリンクはヒーローのすぐ下に、2 つずつ空白なしで並べる", async () => {
  const { md, svgs } = await render(makeData(), { links: LINKS });
  const hero = md.indexOf("hero-light"), works = md.indexOf("### 作ったもの");
  for (const l of LINKS) {
    const i = md.indexOf(`<a href="${l.url}">`);
    assert.ok(i > hero && i < works, l.url);
  }
  assert.deepEqual([...md.matchAll(/assets\/link-[^"]+-light\.svg\?v=\w+" width="([\d.]+%)"/g)].map(m => m[1]), ["50%", "50%"]);
  assert.doesNotMatch(md, /<\/a>\s+<a href="https:\/\/linktr/);
  assert.match(svgs["link-x-light.svg"], />@kotaooka</);
  assert.match(svgs["link-linktree-light.svg"], />Linktree</);
});

test("連絡先のリンクが 3 つなら、3 つ目は横幅いっぱい", async () => {
  const { md } = await render(makeData(), { links: [...LINKS, { label: "Blog", text: "example.com", url: "https://example.com/" }] });
  assert.deepEqual([...md.matchAll(/assets\/link-[^"]+-light\.svg\?v=\w+" width="([\d.]+%)"/g)].map(m => m[1]), ["50%", "50%", "100%"]);
});

test("連絡先のリンクが無ければ、その段を出さない", async () => {
  const { md, svgs } = await render(makeData());
  assert.doesNotMatch(md, /assets\/link-/);
  assert.ok(!Object.keys(svgs).some(n => n.startsWith("link-")));
});

test("すべてのリポジトリへの帯を QC Workbench の帯の下に置き、件数を出す", async () => {
  const data = makeData({ repos: 4 });
  const { md, svgs } = await render(data);
  const qc = md.indexOf("qc-light"), repos = md.indexOf("repos-light"), stats = md.indexOf("stats-light");
  assert.ok(qc < repos && repos < stats);
  assert.match(md, /<a href="https:\/\/github\.com\/kotaooka\?tab=repositories"><picture>[^]*?repos-light/);
  assert.match(svgs["repos-light.svg"], new RegExp(`公開 ${data.repos.length} 件`));
});

test("タイルのファイル名に幅を入れる（位置が入れ替わっても古い形の画像が混ざらない）", async () => {
  const { md, svgs } = await render(makeData({ repos: 3 }), { recentCount: 3 });
  const names = [...md.matchAll(/assets\/(tile-[^"?]+)-light\.svg/g)].map(m => m[1]);
  assert.equal(names.length, 3);
  assert.match(names[0], /-840$/);
  assert.match(names[1], /-412$/);
  assert.match(names[2], /-412$/);
  for (const n of names) assert.ok(svgs[`${n}-light.svg`] && svgs[`${n}-dark.svg`], n);
});
