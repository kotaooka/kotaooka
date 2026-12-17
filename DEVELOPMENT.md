# プロフィール README の作り方

GitHub のプロフィール（https://github.com/kotaooka ）に出る README と画像を作るリポジトリ。

## 仕組み

1. `scripts/fetch.mjs`：GitHub の REST API から公開リポジトリ・言語・本人のコミットを集め、QC Workbench の `index.html` を読んで `data.json` に書く
2. `scripts/render.mjs`：`data.json` から `README.md` と `assets/*.svg` を作る。配色とカードの地は `scripts/neon.mjs`、文字を線で描く部品は `scripts/type.mjs`
3. `.github/workflows/update.yml`：6 時間ごと（JST で 05:47・11:47・17:47・23:47 ごろ）に 1 を動かし、描画のテスト（`test/render.test.mjs`）を通してから 2 を動かし、変わっていればボット名義でコミットする。テストに失敗した回は更新せず、前の README のまま残る

README の並びは、リンク集のカード（`profile.config.json` の `linksPage`）→ 連絡先のリンク（`links` に書いたときだけ）→ Works の見出し → QC Workbench → 固定したもの → Latest の見出し → 新しい順 → Repositories → Activity（数字 4 つ・週ごとのコミットの面グラフ・言語）→ Recently → 支援リンク。

連絡先のリンクは `profile.config.json` の `links`（`label`・`text`・`url`）に書いた順に 2 つずつ並べ、端数は横幅いっぱいにする。空にするとその段は出ない。すべてのリポジトリへの帯は、自作の公開リポジトリ（フォークとこのリポジトリを除く）の件数を出し、リポジトリ一覧へリンクする。

Works・Latest・Repositories は README の段落（`<p>`）を分け、群のあいだに間隔をあける。

Works には先頭に QC Workbench を置き、続けて `pinned` に書いたリポジトリを書いた順に並べる。Latest には公開リポジトリ（フォーク・アーカイブ・入口ページ・`pinned`・`recentExclude` を除く）を作成日の新しい順に `recentCount` 件出す（0 件なら見出しごと出さない）。QC Workbench に載っているものは入口ページの名前・説明・図を使い、載っていないものはリポジトリの説明文（GitHub の About）を出してリポジトリへリンクする（図の代わりに主な言語名）。Works は 1 件目が横幅いっぱい、残りは 2 列。Latest は 2 列。どちらも端数は横幅いっぱいにする。タイルの画像のファイル名には幅を入れる（`tile-car-log-412.svg`）。GitHub は画像を最大 5 分キャッシュするので、新しいリポジトリができてタイルの位置が入れ替わったとき、同じ名前のままだと古い形の画像が新しい枠に入って崩れるため。出したくないリポジトリは `profile.config.json` の `recentExclude` にリポジトリ名で書く。作成日に関係なく常に出したいリポジトリは `pinned` に `{ "repo": リポジトリ名, "url": リンク先 }` で書く（`url` を省くとリポジトリの Website、それも無ければリポジトリへリンク）。`pinned` に書いたものは Latest には重ねて出さない。公開リポジトリに無い名前は出さない。すぐ反映したいときは Actions の「update-profile」を手動で実行する。

## 手元で動かす（PowerShell）

```powershell
$env:GITHUB_TOKEN = (gh auth token)   # なくても動くが、API の回数制限が 60 回/時になる
node scripts/fetch.mjs
node scripts/render.mjs
```

Node 20 以上。依存パッケージはない。

確かめるとき（README と assets は書き換えない。一時フォルダに描く）：

```powershell
node --test test/render.test.mjs
```

`PROFILE_DIR` に `profile.config.json` と `data.json` のあるフォルダを渡すと、そのフォルダに README.md と assets/ を書く。

## 画像について

- 見た目はリンク集（https://kotaooka.github.io/links/ 、リポジトリは `kotaooka/links`）とトーンをそろえる。ダークだけで、明暗の出し分けはしない（OS がライトでも同じ画像）
- 配色はリンク集と同じ（`scripts/neon.mjs` の `C`）：夜空 `#070514`、マゼンタ `#ff3dcb`、シアン `#3df5ff`、バイオレット `#8c7bff`、イエロー `#ffd23d`、グリーン `#5bff9e`。カードは半透明の濃紺 `rgba(20,12,50,.62)` と白 8% の枠線
- カードの形はリンク集のリンクのカード（`kotaooka/links` の `assets/style.css` の `a.lk`）の普段の見た目にそろえる：アイコン枠は 40px・角 12 で、色 24% の地に白い記号。名前 17px・太字、説明 13px。矢印はグループの色で 60% の濃さ。色はリンク集と同じくグループごと（Links はマゼンタ、Works はイエロー、Latest はシアン、Repositories はグリーン）。光る枠はリンク集でもマウスを乗せたときだけなので、画像では使わない
- Works・Latest の見出しはリンク集のグループ見出し（`.grp h2`）と同じく、カードにせず、色の短い線と Unbounded の文字だけにする
- 画像 1 枚がカード 1 枚。外周 6px は透明、角は R14。中は夜空の色に光（マゼンタ・シアン・バイオレット）がゆっくり流れ、細かな粒を重ねる。フィルターは使わない（描画を軽くするため）
- 字体はリンク集と同じ Unbounded（見出し・数字）と Manrope（本文）。画像の中では Web フォントを読めないので、`scripts/fonts/glyphs.json` に入れた字形を線（パス）で描く。字形にない文字（和文など）だけ、閲覧する端末の字体になる
- 字形は `scripts/fonts/make-glyphs.py` でリンク集の woff2 から作る（`pip install fonttools brotli` のうえで `python scripts/fonts/make-glyphs.py <woff2 のあるフォルダ> scripts/fonts/glyphs.json`）。書体のライセンスは `scripts/fonts/OFL.txt`（SIL Open Font License 1.1）
- 見出し・ラベルは英語（Works・Latest・Activity・Recently・Repositories など）。ツールの説明とコミットの文は元のまま
- 動きはすべて CSS アニメーション（SMIL は使わない）。背景の光、カードの中身の小さな浮き上がり、グラフと言語の棒の伸び。文字を透明から出す動きにはしない（動きが始まらない環境で文字が消えないように）。OS で動きを減らす設定にしていると止まる
- 文字の大きさは、数字 38・見出し 15〜18・本文 13〜15・注記 12px。最小 12px
- 数字は公開リポジトリだけから数える。このリポジトリと、ボットのコミットは数えない
- スマホなど画像の表示幅が狭いときは、画像の中の `@media` で字を大きくした簡略版に切り替わる（カードは名前だけ。横幅いっぱいのタイルは、スマホの幅（420px 以下）なら名前だけ、それより広ければ名前と説明、Activity は数字 2 つ、Recently はリポジトリ名だけ）
