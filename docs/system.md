# メインサイト システム説明

## データソース

作品データは `aw-anonymous-writer/novels_lists` リポジトリの `works/` 以下に管理番号フォルダで保管。

サイトは起動時にGitHub API経由で全作品のinfo.jsonを取得し、クライアントサイドで検索する。

## 検索対象

- 作品名（title / short_title）
- タグ
- 紹介文
- ジャンル

## ワークフロー

`.github/workflows/pages.yml` で concurrency を設定し、複数pushが重なってもデプロイが競合しないようにしている。
