# Claude 向けの作業規則

## 作業の規則
- 作業の進め方・確かめ方・Issue・コミットの規則は app-dev-workflow スキルに従う。ここにはこのリポジトリ固有のことだけを書く。
- コミットの作者・コミッタは `kotaooka <115392256+kotaooka@users.noreply.github.com>`。コミット前にこのリポジトリで次を実行する。
  ```
  git config user.name "kotaooka"
  git config user.email "115392256+kotaooka@users.noreply.github.com"
  ```

## コミット
- 自動更新（GitHub Actions）のコミットは `github-actions[bot]` 名義のままにする。

## 編集する場所
- 仕組み・手元での動かし方・画像の注意は `DEVELOPMENT.md` にある。
- `README.md` と `assets/` は `scripts/render.mjs` が作る。直接は編集しない。
- リンク・件数は `profile.config.json`、配置と文言は `scripts/render.mjs`、配色とカードの地は `scripts/neon.mjs`、文字を線で描く部品は `scripts/type.mjs` を直す。字形のデータ `scripts/fonts/glyphs.json` は手で直さず `make-glyphs.py` で作り直す。
- 直したら `node --test test/render.test.mjs` を通す。
- ツールの一覧・説明・図は QC Workbench（`kotaooka/qc-workbench`、https://kotaooka.github.io/qc-workbench/）の `index.html` の `tools` 配列と `figs` から取る。ここには写さない。
  QC Workbench に載っていないリポジトリは、GitHub のリポジトリの説明文（About）を使う。

## 見た目と言葉づかい
- 文言の規則（支援リンクなど）は qc-workbench の `DESIGN.md` に従う。字体と配色はリンク集にそろえる（下の行）。
- 見た目（配色・字体・カード・動き）はリンク集（`kotaooka/links`）とトーンをそろえる。DESIGN.md の基本色にはそろえない。決まりは `DEVELOPMENT.md` の「画像について」にある。
- 見出し・ラベルは英語。支援リンクの文言は DESIGN.md 4 章のまま。
