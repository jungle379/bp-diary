# からだ日記

Next.js、Mantine、TanStack Query、Clerk、Turso を使った血圧・食事記録アプリです。記録は日付ごとに保存され、ClerkのユーザーIDで分離されます。

## ローカル起動

必要環境: Node.js 20以降、npm。

```bash
npm install
npm run dev
```

Clerkの開発用キーはこの作業環境の `.env.local` に作成されています。GitHubからクローンした場合は、Clerk DashboardのAPI Keysからキーを取得し、Tursoの認証情報とあわせて `.env.local` に設定してください（`.env.local` はGit管理対象外です）。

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

テーブル定義は `db/schema.sql` にあります。各APIはログインを確認し、読み書き時に必ず本人のClerkユーザーIDで絞り込みます。

## Vercelデプロイ

GitHubリポジトリをVercelへインポートし、次の環境変数をProduction/Preview/Developmentへ登録してください。

- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
- `CLERK_SECRET_KEY`
- `NEXT_PUBLIC_CLERK_SIGN_IN_URL` (`/sign-in`)
- `NEXT_PUBLIC_CLERK_SIGN_UP_URL` (`/sign-up`)
- `TURSO_DATABASE_URL`
- `TURSO_AUTH_TOKEN`

Clerk Dashboardで本番用の許可ドメインとリダイレクトURLを設定します。環境変数を登録したあと再デプロイしてください。

## チェック

```bash
npm run typecheck
npm run lint
npm run build
```

このアプリは記録補助を目的としており、医療上の判断・診断・治療の代わりにはなりません。
