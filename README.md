# TaskManagement — Trello風カンバンアプリ

## ローカルで開く

```bash
git clone https://github.com/yusu31/TaskManagement.git
cd TaskManagement
./start.sh --setup   # 初回のみ（依存インストール込み）
```

起動後は [http://localhost:5173](http://localhost:5173) を開いてください（バックエンド API は `http://localhost:8080`）。

---

RaiseTech の課題として作成している、カンバン形式のタスク管理 Web アプリです。  
カードをカラム間でドラッグ&ドロップすることで、タスクの進捗を視覚的に管理できます。

---

## デモ動画

> 検索・タスク移動・花火アニメーションの流れをご覧いただけます。

<video src="docs/assets/demo.mp4" controls width="100%"></video>

---

## スクリーンショット

### カンバンボード（ライトモード）

![カンバンボード](docs/assets/screenshots/main-board.png)

### タスク編集モーダル

![タスク編集モーダル](docs/assets/screenshots/task-edit-modal.png)

### ダークモード

![ダークモード](docs/assets/screenshots/dark-mode.png)

### 集中力スコア（天気 API 連携）

> 気象データからその日の集中しやすさをリアルタイムで予測してヘッダーに表示します。

![集中力スコア](docs/assets/screenshots/focus-score.png)

### タスク完了アニメーション

> タスクを完了カラムへ移動するたびに達成エフェクトが発動。10回達成で花火が全画面に打ち上がります🎆

![タスク完了アニメーション](docs/assets/screenshots/task-complete.gif)

---

## 技術スタック

| レイヤー | 技術 | バージョン |
|----------|------|------------|
| フロントエンド | React + TypeScript + Vite | React 19 / TS 6 / Vite 8 |
| バックエンド | Java + Spring Boot | Java 21 (LTS) / Spring Boot 3.4.5 |
| ビルドツール | Gradle | 8 |
| ORM | Spring Data JPA + Hibernate | Spring Boot 付属 |
| API 仕様書 | SpringDoc OpenAPI (Swagger) | 2.8.8 |
| データベース | PostgreSQL | 17 |
| インフラ | AWS（EC2・RDS・VPC） | ap-northeast-1（東京）|
| IaC | Terraform | 1.15.5 |
| バージョン管理 | Git / GitHub | — |

---

## ディレクトリ構成

```
TaskManagement/
├── backend/          # Spring Boot アプリケーション（ポート 8080）
├── frontend/         # Vite + React + TypeScript（ポート 5173）
│   └── src/
│       └── hooks/    # カスタムフック（useTaskData / useTaskActions 等）
├── terraform/        # Terraform によるインフラ定義（VPC・EC2・RDS 等）
├── docs/             # 各種設計・要件ドキュメント
├── prototype/        # HTML/CSS/JS プロトタイプ
├── docker-compose.yml
└── CLAUDE.md
```

---

## 起動手順

### 前提条件

- Java 21 以上
- Docker Desktop
- Node.js 20 以上

### 1. データベースを起動（PostgreSQL）

```powershell
docker-compose up -d
```

### 2. バックエンドを起動（ポート 8080）

```powershell
cd backend
.\gradlew bootRun
```

起動後、Swagger UI で API 仕様を確認できます：  
http://localhost:8080/swagger-ui.html

### 3. フロントエンドを起動（別ターミナル、ポート 5173）

```powershell
cd frontend
npm install
npm run dev
```

ブラウザで http://localhost:5173 を開くとアプリが表示されます。

---

## 実装済み機能

### カンバンボード基本操作

| 機能 | 説明 |
|------|------|
| タスク追加 | カラム内にタスクカードを追加 |
| タスク編集 | モーダルでタイトル・説明・優先度・期限・ラベルを編集 |
| タスク削除 | 確認ダイアログ付きで削除 |
| タスク複製 | カードをワンクリックで複製 |
| カード移動 | ドラッグ&ドロップでカラム間を移動・カラム内で並び替え |
| カラム追加 | 任意の名前でカラムを追加 |
| カラム削除 | カラムをアーカイブ（復元可能） |
| カラムリネーム | カラム名をインライン編集 |
| カラム色変更 | カラムのアクセントカラーを変更 |
| カラム並び替え | ドラッグ&ドロップでカラム順序を変更 |

### タスク管理

| 機能 | 説明 |
|------|------|
| 優先度設定 | 高・中・低の3段階、カード左端のバーで色分け表示 |
| 期限設定 | 期限バッジで「期限切れ / 今日 / 今週」を色分け表示 |
| カラーラベル | カスタムラベルの追加・色管理・フィルター連動 |
| インライン編集 | タイトルをダブルクリックでその場編集 |

### 検索・フィルター

| 機能 | 説明 |
|------|------|
| キーワード検索 | タイトルをリアルタイムで絞り込み |
| 優先度フィルター | 高・中・低で絞り込み |
| 期限フィルター | 期限切れ / 今日 / 今週 で絞り込み |
| ラベルフィルター | 指定ラベルを持つカードのみ表示 |

### 複数選択・一括操作

| 機能 | 説明 |
|------|------|
| 複数選択 | チェックボックスで複数タスクを選択 |
| まとめて削除 | 選択したタスクを一括削除（確認ダイアログ付き） |
| まとめて移動 | 選択中タスクをドラッグして別カラムへ一括移動 |

### UI / テーマ

| 機能 | 説明 |
|------|------|
| カラーテーマ | Rose / Blossom / Honey など 10 色のテーマ |
| ダークモード | ワンクリックで切り替え |
| 統計パネル | 完了数・合計タスク数などをヘッダー下に表示 |

### 特殊機能

| 機能 | 説明 |
|------|------|
| 達成エフェクト | タスクを完了リストへ移動した回数に応じて段階的な祝福演出 |
| 集中力スコア | 気象データから今日の集中しやすさを予測してヘッダーに表示 |
| アーカイブ | 削除したカラムをアーカイブして後から復元可能 |
| JSON エクスポート | ボード全体を JSON でバックアップ |

---

## API エンドポイント

### タスク (`/api/tasks`)

| メソッド | パス | 処理 |
|----------|------|------|
| GET | `/api/tasks` | タスク一覧取得 |
| GET | `/api/tasks/{id}` | タスク取得 |
| GET | `/api/tasks/search` | キーワード・優先度で検索 |
| POST | `/api/tasks` | タスク作成 |
| PUT | `/api/tasks/{id}` | タスク更新（タイトル・優先度・期限・ラベル・カラム） |
| PUT | `/api/tasks/reorder` | タスク順序一括更新 |
| DELETE | `/api/tasks/{id}` | タスク削除 |

### カラム (`/api/columns`)

| メソッド | パス | 処理 |
|----------|------|------|
| GET | `/api/columns` | カラム一覧取得 |
| GET | `/api/columns/archived` | アーカイブ済みカラム一覧取得 |
| POST | `/api/columns` | カラム作成 |
| PUT | `/api/columns/reorder` | カラム順序一括更新 |
| PATCH | `/api/columns/{id}/name` | カラム名変更 |
| PATCH | `/api/columns/{id}/color` | アクセントカラー変更 |
| DELETE | `/api/columns/{id}/tasks` | カラム内タスク全削除 |
| POST | `/api/columns/{id}/archive` | カラムをアーカイブ |
| POST | `/api/columns/{id}/restore` | アーカイブ済みカラムを復元 |

詳細は [docs/design.md](docs/design.md) を参照してください。

---

## ドキュメント一覧

| ドキュメント | 内容 |
|--------------|------|
| [docs/requirements.md](docs/requirements.md) | 要件定義書（目的・機能一覧・ユースケース） |
| [docs/functional-requirements.md](docs/functional-requirements.md) | 機能要件定義書 |
| [docs/tech-stack.md](docs/tech-stack.md) | 技術スタック詳細・選定理由 |
| [docs/design.md](docs/design.md) | システム設計書（ER図・APIエンドポイント） |
| [docs/database-design.md](docs/database-design.md) | データベース設計書（テーブル定義） |
| [docs/screen-design.md](docs/screen-design.md) | 画面設計書（ワイヤーフレーム） |
| [docs/infrastructure.md](docs/infrastructure.md) | インフラ構成（AWS 構成図・サービス説明・Terraform 構成） |

---

## 課題提出ファイル（RaiseTech）

| ファイル | 内容 |
|----------|------|
| [理解度チェック](docs/assignments/understanding-check.md) | ネットワーク・DB・Webアプリの仕組みに関する理解度チェック回答 |
| [AIレビュー結果](docs/assignments/review.md) | Claude（AI）によるコード簡易レビュー |
