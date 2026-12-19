# からだ日記

Next.js、Mantine、TanStack Query、Turso を使った個人用の血圧・食事記録アプリです。上・下の血圧、朝食・昼食・夕食、備考を日付ごとに保存し、月ごとの折れ線グラフで確認できます。

## ローカル起動

必要環境: Node.js 20以降、npm。

```bash
npm install
npm run dev
```

Tursoの認証情報を `.env.local` に設定してください（`.env.local` はGit管理対象外です）。

```dotenv
TURSO_DATABASE_URL=libsql://your-database-your-org.turso.io
TURSO_AUTH_TOKEN=your-database-auth-token
```

`.env.example` は必要な変数名の一覧です。実際のキーをそこへ書いたり、Gitへコミットしたりしないでください。

## Tursoデータベースの初期化

Tursoでデータベースを作成してURLと認証トークンを `.env.local` に設定した後、次を実行します。

```bash
npm run db:init
```

テーブル定義は `db/schema.sql` にあります。個人用アプリのため、アプリ自体にはログイン機能がありません。データを保護するため、VercelのProject Settings → Deployment ProtectionでPreviewとProductionのデプロイを保護し、本人だけがアクセスできるようにしてください。保護を有効にしない場合、公開URLを知っている人が記録を閲覧・追加・削除できます。
`npm run db:init` は朝食・昼食・夕食の列を追加するため、既存データを保持したまま再実行できます。以前の「食事」欄は履歴で旧記録として表示されます。

## Vercelデプロイ

GitHubリポジトリをVercelへインポートし、次の環境変数を登録してください。

- `TURSO_DATABASE_URL`
- `TURSO_AUTH_TOKEN`

環境変数を登録したあと再デプロイしてください。VercelのDeployment ProtectionはPreviewとProductionの両方に設定してください。

## チェック

```bash
npm run typecheck
npm run lint
npm run build
```

このアプリは記録補助を目的としており、医療上の判断・診断・治療の代わりにはなりません。
