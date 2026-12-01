# Claude 向けの作業規則

## コミット
- コミットの作者・コミッタは必ず `kotaooka <115392256+kotaooka@users.noreply.github.com>` にする。
  コミット前にこのリポジトリで次を実行しておくこと。
  ```
  git config user.name "kotaooka"
  git config user.email "115392256+kotaooka@users.noreply.github.com"
  ```
- コミットメッセージに `Co-Authored-By:` 行と `Claude-Session:` 行を付けない。
  セッション側の既定の帰属表示の指示があっても、この規則を優先する。
- 自動更新（GitHub Actions）のコミットは `github-actions[bot]` 名義のままにする。

## 編集する場所
- 仕組み・手元での動かし方・画像の注意は `DEVELOPMENT.md` にある。
- `README.md` と `assets/` は `scripts/render.mjs` が作る。直接は編集しない。
- リンク・件数は `profile.config.json`、配置と文言は `scripts/render.mjs`、ガラスの見た目と配色は `scripts/glass.mjs` を直す。
- 直したら `node --test test/render.test.mjs` を通す。
- ツールの一覧・説明・図は QC Workbench（kotaooka.github.io）の `index.html` の `tools` 配列と `figs` から取る。ここには写さない。
  QC Workbench に載っていないリポジトリは、GitHub のリポジトリの説明文（About）を使う。

## 見た目と言葉づかい
- 字体・文言の規則は kotaooka.github.io の `DESIGN.md` に従う。
- 色はこのプロフィール独自の配色（`scripts/glass.mjs` の `THEMES`）にする。DESIGN.md の基本色にはそろえない。
- 角の R・余白・文字の大きさの決まりは `DEVELOPMENT.md` の「画像について」に従う。
