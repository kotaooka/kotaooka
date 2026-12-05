# Claude 向けの作業規則

<!-- common-rules:begin kotaooka/kotaooka.github.io の rules/common.md から tools/sync_rules.py で同期する。この区画は直接直さない -->
## 共通の規則
- 返答は日本語。コード内コメントは書かない。
- 頼まれていない機能・画面要素・変更は足さない。範囲外の変更が必要なら、先に理由を添えて確認する。
- 作業中に依頼の範囲外の問題・改善点を見つけたら、直さずに Issue に起票して報告する。ラベルはリポジトリにあるもの（不具合・改善など）から選ぶ。`.github/ISSUE_TEMPLATE/` があれば、本文はその欄（現象・期待する動き・根拠・完了の条件など）に沿って書く。
- テストを通すために期待値・許容差を緩めたり、テストを消したり飛ばしたりしない。合わないときは原因を調べ、直せなければ報告する。
- Issue の「完了の条件」を満たしたことを確かめてから閉じる。満たせない点が残れば、Issue にコメントで書いて開いたままにする。
- コミットの作者・コミッタは `kotaooka <115392256+kotaooka@users.noreply.github.com>`。コミット前にこのリポジトリで次を実行する。
  ```
  git config user.name "kotaooka"
  git config user.email "115392256+kotaooka@users.noreply.github.com"
  ```
- Issue を直すコミットには `Fixes #番号` を付ける。1 つのコミットに複数の Issue の修正を混ぜない。
<!-- common-rules:end -->

## コミット
- 自動更新（GitHub Actions）のコミットは `github-actions[bot]` 名義のままにする。

## 編集する場所
- 仕組み・手元での動かし方・画像の注意は `DEVELOPMENT.md` にある。
- `README.md` と `assets/` は `scripts/render.mjs` が作る。直接は編集しない。
- リンク・件数は `profile.config.json`、配置と文言は `scripts/render.mjs`、配色とカードの地は `scripts/neon.mjs`、文字を線で描く部品は `scripts/type.mjs` を直す。字形のデータ `scripts/fonts/glyphs.json` は手で直さず `make-glyphs.py` で作り直す。
- 直したら `node --test test/render.test.mjs` を通す。
- ツールの一覧・説明・図は QC Workbench（kotaooka.github.io）の `index.html` の `tools` 配列と `figs` から取る。ここには写さない。
  QC Workbench に載っていないリポジトリは、GitHub のリポジトリの説明文（About）を使う。

## 見た目と言葉づかい
- 文言の規則（支援リンクなど）は kotaooka.github.io の `DESIGN.md` に従う。字体と配色はリンク集にそろえる（下の行）。
- 見た目（配色・字体・カード・動き）はリンク集（`kotaooka/links`）とトーンをそろえる。DESIGN.md の基本色にはそろえない。決まりは `DEVELOPMENT.md` の「画像について」にある。
- 見出し・ラベルは英語。支援リンクの文言は DESIGN.md 4 章のまま。
