# TaskManagement プロジェクト ガイドライン

> グローバル CLAUDE.md のルール（日本語応答・GitHubワークフロー・トークン節約）をすべて適用すること。
> 以下はこのプロジェクト固有の追加・強化ルール。**いかなる例外も認めません。**

---

## GitHub ワークフロー補足

ブランチ命名の具体例（Issue番号必須）:
- `feature/add-task-labels-#12`
- `fix/task-drag-not-working-#34`
- `chore/setup-docker-#5`

---

## 品質チェック（Quality Check）

### ルール

- 品質チェック作業はすべて **1つのIssue + 1つのPR** でまとめて対応すること
- 各チェック項目は独立していないため、分割は不要

### フロントエンド

```powershell
cd frontend
npm run lint
# → 0 errors, 0 warnings を確認
```

| 確認観点 | 内容 |
|---|---|
| `react-hooks/set-state-in-effect` | `useEffect` 内で `setState` を同期呼び出ししていないか |
| `react-hooks/exhaustive-deps` | 依存配列に漏れがないか |
| `react/jsx-key` | `.map()` 内の Fragment に `key` があるか |
| ESLint プラグイン | `eslint-plugin-react` が `eslint.config.js` で有効になっているか |

### バックエンド

```powershell
cd backend
.\gradlew check
# → BUILD SUCCESSFUL を確認
```

| 確認観点 | 内容 |
|---|---|
| import | 完全修飾名を使わず `import` に統一されているか |
| Enum 型 | `priority`/`status` 等が `@Enumerated(EnumType.STRING)` で定義されているか |
| N+1 対策 | `@ElementCollection` に `@BatchSize` があるか |
| 例外ハンドリング | `@RestControllerAdvice` でバリデーションエラーを統一処理しているか |

### ドキュメント整合性

> **ドキュメントは実装を「正」として修正する。ドキュメントに合わせて実装を変えない。**

| ファイル | 確認観点 |
|---|---|
| `docs/requirements.md` | 技術スタック・制約が実装と一致しているか |
| `docs/design.md` | ER図・APIエンドポイントが実装と一致しているか |
| `docs/database-design.md` | テーブル設計が実際のEntityと一致しているか |

---

## サーバー起動・ポート管理（厳守）

### 使用ポート

| サーバー | ポート | 変更可否 |
|---|---|---|
| バックエンド（Spring Boot） | **8080** | 禁止 |
| フロントエンド（Vite） | **5173** | 禁止 |
| データベース（PostgreSQL） | **5432** | 禁止 |

### ポート競合時の対応ルール

サーバー起動前に必ずポートの使用状況を確認し、**競合している場合は該当プロセスを停止してから指定ポートで起動すること。**

```powershell
# ポート使用状況の確認
netstat -ano | findstr :<ポート番号>

# 競合プロセスの停止（PIDを確認してから実行）
taskkill /PID <PID> /F
```

### 禁止事項

- **別ポートでの代替起動は絶対に行わない**（例: 8081, 5174 など）
- ポートを変更するためにアプリの設定ファイルを書き換えることも禁止
- 理由: Viteプロキシ設定・CORS設定が特定ポートを前提としており、別ポートでは正常動作しない

### 起動手順

```powershell
# 1. Dockerでデータベースを起動
docker-compose up -d

# 2. バックエンドを起動（ポート8080）
cd backend
.\gradlew bootRun

# 3. フロントエンドを起動（別ターミナル、ポート5173）
cd frontend
npm run dev
```

---

## ディレクトリ構成

```
TaskManagement/
├── backend/          # Spring Boot アプリケーション
├── frontend/         # Vite + React + TypeScript
│   └── src/
│       └── hooks/    # カスタムフック（useTaskData / useTaskActions 等）
├── docs/             # ドキュメント類
├── prototype/        # HTML/CSS/JS プロトタイプ
├── docker-compose.yml
└── CLAUDE.md
```

## 技術スタック

- バックエンド: Java / Spring Boot（ポート8080）
- データベース: PostgreSQL（Docker、ポート5432）
- フロントエンド: Vite + React + TypeScript（ポート5173）
