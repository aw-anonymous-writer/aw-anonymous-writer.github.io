# メインサイト システム説明

「匿名の作家さん」の公式サイト。作品検索と管理番号の説明を含む。

## データソース

作品データは `aw-anonymous-writer/novels_lists` リポジトリの `works/` 以下に管理番号フォルダで保管。

サイトは起動時にGitHub経由で全作品のinfo.jsonを取得し、クライアントサイドで検索する。

## 管理番号

`AWN-XXXX-Y` 形式。サイト上でも説明を掲載。

## ワークフロー

`.github/workflows/pages.yml` で concurrency を設定し、複数pushが重なってもデプロイが競合しないようにしている。
