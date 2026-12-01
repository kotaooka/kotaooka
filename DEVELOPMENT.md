# プロフィール README の作り方

GitHub のプロフィール（https://github.com/kotaooka ）に出る README と画像を作るリポジトリ。

## 仕組み

1. `scripts/fetch.mjs`：GitHub の REST API から公開リポジトリ・言語・本人のコミットを集め、QC Workbench の `index.html` を読んで `data.json` に書く
2. `scripts/render.mjs`：`data.json` から `README.md` と `assets/*.svg`（明・暗の 2 種）を作る。ガラスの見た目と配色は `scripts/glass.mjs`
3. `.github/workflows/update.yml`：毎日 05:47（JST）ごろに 1 を動かし、描画のテスト（`test/render.test.mjs`）を通してから 2 を動かし、変わっていればボット名義でコミットする。テストに失敗した日は更新せず、前の README のまま残る

README の並びは、ヒーロー（名前と週ごとのコミットの面グラフ）→ 連絡先のリンク → 作ったもの → QC Workbench の帯 → すべてのリポジトリへの帯 → 活動の記録 → 最近の更新 → 支援リンク。

連絡先のリンクは `profile.config.json` の `links`（`label`・`text`・`url`）に書いた順に 2 つずつ並べ、端数は横幅いっぱいにする。空にするとその段は出ない。すべてのリポジトリへの帯は、自作の公開リポジトリ（フォークとこのリポジトリを除く）の件数を出し、リポジトリ一覧へリンクする。

「作ったもの」は、公開リポジトリ（フォーク・アーカイブ・入口ページを除く）を作成日の新しい順に `recentCount` 件出す。QC Workbench に載っているものは入口ページの名前・説明・図を使い、載っていないものはリポジトリの説明文（GitHub の About）を出してリポジトリへリンクする（図の代わりに主な言語名）。1 件目は横幅いっぱい、残りは 2 列で、端数は横幅いっぱいにする。タイルの画像のファイル名には幅を入れる（`tile-car-log-412-dark.svg`）。GitHub は画像を最大 5 分キャッシュするので、新しいリポジトリができてタイルの位置が入れ替わったとき、同じ名前のままだと古い形の画像が新しい枠に入って崩れるため。QC Workbench は件数に関係なく下の細い帯で常に出す。出したくないリポジトリは `profile.config.json` の `recentExclude` にリポジトリ名で書く。すぐ反映したいときは Actions の「update-profile」を手動で実行する。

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

- 画像の中では Web フォントを読めないため、閲覧する端末の字体で表示される（Windows は BIZ UDPゴシック、Mac はヒラギノ。名前の大きな字は Segoe UI Variable Display・SF Pro Display を先に使う）
- 見た目はリキッドグラス風。各画像の地に色の光が巡り、その上のガラスの板の内側で方眼だけを SVG フィルターで歪ませる（動く部分にフィルターをかけると描画が重くなるため）。ガラスの板は画像の中に描いた地だけを透かし、GitHub のページそのものは透けない
- 角の R は外枠 24・ガラス 16（外枠 − 余白 8）・内側の部品 10。余白は 8px 刻み（ガラスの縁から部品まで 16、文字まで 24）。文字は 76・38・18・14・12px の 5 段階で、最小 12px
- 動きはすべて CSS アニメーション（SMIL は使わない）。OS で動きを減らす設定にしていると止まる
- 配色はこのプロフィール独自のもの（`scripts/glass.mjs` の `THEMES`）。QC Workbench の DESIGN.md の基本色は使わない
- 数字は公開リポジトリだけから数える。このリポジトリと、ボットのコミットは数えない
- スマホなど画像の表示幅が 600px 以下のときは、画像の中の `@media` で字を大きくした簡略版に切り替わる（ヒーローはグラフの文字を隠す、作ったものは図と名前、活動の記録は数字 2 つと主な言語、最近の更新は日付とリポジトリ名を 1 行ずつ）。`@media` を解さない環境では従来の表示のまま
