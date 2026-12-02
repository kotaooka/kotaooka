# プロフィール README の作り方

GitHub のプロフィール（https://github.com/kotaooka ）に出る README と画像を作るリポジトリ。

## 仕組み

1. `scripts/fetch.mjs`：GitHub の REST API から公開リポジトリ・言語・本人のコミットを集め、QC Workbench の `index.html` を読んで `data.json` に書く
2. `scripts/render.mjs`：`data.json` から `README.md` と `assets/*.svg` を作る。配色とカードの地は `scripts/neon.mjs`、文字を線で描く部品は `scripts/type.mjs`
3. `.github/workflows/update.yml`：6 時間ごと（JST で 05:47・11:47・17:47・23:47 ごろ）に 1 を動かし、描画のテスト（`test/render.test.mjs`）を通してから 2 を動かし、変わっていればボット名義でコミットする。テストに失敗した回は更新せず、前の README のまま残る

README の並びは、リンク集のカード（`profile.config.json` の `linksPage`）→ 連絡先のリンク（`links` に書いたときだけ）→ Works の見出し → 作ったもの → QC Workbench → Repositories → Activity（数字 4 つ・週ごとのコミットの面グラフ・言語）→ Recently → 支援リンク。

連絡先のリンクは `profile.config.json` の `links`（`label`・`text`・`url`）に書いた順に 2 つずつ並べ、端数は横幅いっぱいにする。空にするとその段は出ない。すべてのリポジトリへの帯は、自作の公開リポジトリ（フォークとこのリポジトリを除く）の件数を出し、リポジトリ一覧へリンクする。

「作ったもの」は、公開リポジトリ（フォーク・アーカイブ・入口ページを除く）を作成日の新しい順に `recentCount` 件出す。QC Workbench に載っているものは入口ページの名前・説明・図を使い、載っていないものはリポジトリの説明文（GitHub の About）を出してリポジトリへリンクする（図の代わりに主な言語名）。1 件目は横幅いっぱい、残りは 2 列で、端数は横幅いっぱいにする。タイルの画像のファイル名には幅を入れる（`tile-car-log-412.svg`）。GitHub は画像を最大 5 分キャッシュするので、新しいリポジトリができてタイルの位置が入れ替わったとき、同じ名前のままだと古い形の画像が新しい枠に入って崩れるため。QC Workbench は件数に関係なく下の細い帯で常に出す。出したくないリポジトリは `profile.config.json` の `recentExclude` にリポジトリ名で書く。作成日に関係なく常に出したいリポジトリは `pinned` に `{ "repo": リポジトリ名, "url": リンク先 }` で書く（`url` を省くとリポジトリの Website、それも無ければリポジトリへリンク）。書いた順に「作ったもの」の先頭に並び、`recentCount` 件の新しい順はその後ろに続く（重ねては出さない）。公開リポジトリに無い名前は出さない。すぐ反映したいときは Actions の「update-profile」を手動で実行する。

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
- 配色はリンク集と同じ（`scripts/neon.mjs` の `C`）：夜空 `#070514`、マゼンタ `#ff3dcb`、シアン `#3df5ff`、バイオレット `#a99cff`、イエロー `#ffd23d`、グリーン `#5bff9e`。カードは半透明の濃紺 `rgba(20,12,50,.62)` と白 8% の枠線
- 画像 1 枚がカード 1 枚。外周 6px は透明、角は R14。中は夜空の色に光（マゼンタ・シアン・バイオレット）がゆっくり流れ、細かな粒を重ねる。フィルターは使わない（描画を軽くするため）
- 字体はリンク集と同じ Unbounded（見出し・数字）と Manrope（本文）。画像の中では Web フォントを読めないので、`scripts/fonts/glyphs.json` に入れた字形を線（パス）で描く。字形にない文字（和文など）だけ、閲覧する端末の字体になる
- 字形は `scripts/fonts/make-glyphs.py` でリンク集の woff2 から作る（`pip install fonttools brotli` のうえで `python scripts/fonts/make-glyphs.py <woff2 のあるフォルダ> scripts/fonts/glyphs.json`）。書体のライセンスは `scripts/fonts/OFL.txt`（SIL Open Font License 1.1）
- 見出し・ラベルは英語（Works・Activity・Recently・Repositories など）。ツールの説明とコミットの文は元のまま
- 動きはすべて CSS アニメーション（SMIL は使わない）。背景の光、カードの中身の小さな浮き上がり、グラフと言語の棒の伸び。文字を透明から出す動きにはしない（動きが始まらない環境で文字が消えないように）。OS で動きを減らす設定にしていると止まる
- 文字の大きさは、数字 38・見出し 16〜18・本文 13〜15・注記 12px。最小 12px
- 数字は公開リポジトリだけから数える。このリポジトリと、ボットのコミットは数えない
- スマホなど画像の表示幅が狭いときは、画像の中の `@media` で字を大きくした簡略版に切り替わる（カードは名前だけ、Activity は数字 2 つ、Recently はリポジトリ名だけ）
