# TaskManagement プロジェクト ガイドライン

## 日本語で応答する

すべての応答・説明・コメントは日本語で行うこと。

---

## GitHub ワークフロー（厳守）

> これらのルールは Claude Code としての動作に適用される強制ルールです。
> **いかなる例外も認めません。**

### 1. Issue ファーストの原則

- **作業を始める前に必ず GitHub Issue を作成すること**
- バグ修正・新機能・リファクタリング・ドキュメント更新のいかなる変更も Issue なしに着手してはならない
- Issue には以下を含めること:
  - 何をするのか（タイトル）
  - なぜするのか（本文）
  - 完了条件（できれば箇条書き）

### 2. ブランチ命名規則

**フォーマット:** `{type}/{短い説明}-#{番号}`

| type | 用途 |
|------|------|
| `feature` | 新機能の追加 |
| `fix` | バグ修正 |
| `docs` | ドキュメント変更 |
| `refactor` | リファクタリング（機能変更なし） |
| `test` | テスト追加・修正 |
| `chore` | 設定・依存関係などのメンテナンス |

**例:**
- `feature/add-task-labels-#12`
- `fix/task-drag-not-working-#34`
- `chore/setup-docker-#5`

**禁止パターン:**
- `main` への直接プッシュ
- `test-branch`, `tmp`, `wip` など説明のないブランチ名
- Issue 番号なしのブランチ

### 3. コミットメッセージ規則

**フォーマット:** `{type}: {変更内容の説明（日本語）}`

- **説明は日本語で記述すること**（既存の履歴に合わせる）
- type は英語のまま（`feat`, `fix` 等）

```
feat: タスクのラベル機能を追加

- ラベルのCRUD APIを実装
- フロントエンドのラベル選択UIを追加

Closes #12
```

| type | 用途 |
|------|------|
| `feat` | 新機能 |
| `fix` | バグ修正 |
| `docs` | ドキュメント |
| `refactor` | リファクタリング |
| `test` | テスト |
| `chore` | その他メンテナンス |
| `style` | フォーマット変更（動作変更なし） |

- 1行目は50文字以内を目安にする
- 関連 Issue は `Closes #番号` で紐付ける

### 4. プルリクエスト（PR）ルール

- **PR なしに main ブランチにマージしてはならない**
- PR には必ず対応する Issue を `Closes #番号` で参照すること
- PR タイトルはコミットメッセージと同じフォーマットに従う
- PR 本文には以下を記載する:
  1. 変更内容の概要
  2. テスト方法・確認手順
  3. 関連 Issue のリンク

### 5. 禁止事項

以下の操作は**絶対に行わない:**

- `git push origin main`（直接プッシュ）
- `git push --force` / `git push -f`（強制プッシュ）
- Issue を作成せずにブランチを切る
- PR なしで main にマージする
- 命名規則に違反したブランチ名を使う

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

> **いかなる例外も認めません。**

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
├── docs/             # ドキュメント類
├── prototype/        # HTML/CSS/JS プロトタイプ
├── docker-compose.yml
└── CLAUDE.md
```

## 技術スタック

- バックエンド: Java / Spring Boot（ポート8080）
- データベース: PostgreSQL（Docker、ポート5432）
- フロントエンド: Vite + React + TypeScript（ポート5173）
