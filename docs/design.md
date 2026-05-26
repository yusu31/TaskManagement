# システム設計書

## タスク管理アプリ（Trello風）

| 項目 | 内容 |
|------|------|
| 作成日 | 2026-05-08 |
| バージョン | 1.0 |
| 作成者 | yusu |

---

## 1. 画面遷移図

このアプリは1画面で完結するため、「ページ移動」ではなく「画面の状態変化」で表現する。

```mermaid
stateDiagram-v2
    [*] --> ボード画面

    ボード画面 --> タスク作成モーダル   : タスク追加ボタン押下
    ボード画面 --> タスク編集モーダル   : タスクカードクリック
    ボード画面 --> 削除確認ダイアログ   : タスク削除ボタン押下
    ボード画面 --> カラム追加入力中     : ＋ボタン押下
    ボード画面 --> 削除確認ダイアログ   : カラム削除ボタン押下

    タスク作成モーダル --> ボード画面   : 保存 / キャンセル
    タスク編集モーダル --> ボード画面   : 保存 / キャンセル
    タスク編集モーダル --> 削除確認ダイアログ : 削除ボタン押下

    削除確認ダイアログ --> ボード画面   : 削除実行 / キャンセル

    カラム追加入力中 --> ボード画面     : 追加 / キャンセル
```

---

## 2. データフロー図

ユーザーの操作がどのようにデータとして流れるかを示す。

```mermaid
flowchart LR
    User([ユーザー])

    subgraph Frontend["フロントエンド（React）"]
        UI[画面 / コンポーネント]
        State[状態管理]
    end

    subgraph Backend["バックエンド（API サーバー）"]
        API[REST API]
    end

    subgraph Database["データベース"]
        DB[(PostgreSQL)]
    end

    User -->|操作| UI
    UI <-->|状態の読み書き| State
    State -->|APIリクエスト| API
    API -->|レスポンス| State
    API <-->|SQL| DB
```

---

## 3. ER図（テーブル設計）

### 概要

> **現在の実装**（Spring Boot + JPA による自動生成）

| テーブル | 日本語名 | 説明 |
|----------|----------|------|
| board_columns | カラム | ボードの列（リスト）。名前・表示順・アーカイブ状態を持つ |
| tasks | タスク | カード1枚分のデータ。どのカラムに属するかを `column_id` で管理する |
| task_labels | タスクラベル | 1つのタスクに複数のラベル文字列を紐付ける（@ElementCollection） |

### ER図

```mermaid
erDiagram
    board_columns {
        bigint      id          PK  "自動採番"
        varchar     name            "カラム名（必須）"
        integer     position        "表示順"
        varchar     accent_color    "ヘッダー色（任意）"
        timestamp   archived_at     "アーカイブ日時（NULL = 有効）"
        timestamp   created_at      "作成日時"
    }

    tasks {
        bigint      id          PK  "自動採番"
        bigint      column_id   FK  "所属カラム（board_columns.id）"
        varchar     title           "タスク名（必須）"
        text        description     "説明文（任意）"
        varchar     priority        "優先度: HIGH / MEDIUM / LOW"
        integer     position        "カラム内の表示順"
        date        due_date        "期限日（任意）"
        timestamp   created_at      "作成日時（自動設定）"
        timestamp   updated_at      "更新日時（自動更新）"
    }

    task_labels {
        bigint  task_id     FK  "どのタスクに属するか"
        varchar label           "ラベル文字列（例: 重要）"
    }

    board_columns ||--o{ tasks : "1つのカラムに複数のタスクが属する"
    tasks ||--o{ task_labels : "1つのタスクに複数のラベルを付けられる"
```

### ラベルの持ち方について

ラベルは独立したテーブルではなく、`@ElementCollection` で文字列のリストとして `task_labels` テーブルに格納する。

```
タスク「課題を終わらせる」→ ラベル "重要", "スクール"
タスク「買い物する」       → ラベル "重要"
```

| task_id | label  |
|---------|--------|
| 1       | 重要   |
| 1       | スクール |
| 2       | 重要   |

ラベルの色設定はフロントエンドの `localStorage` で管理する（DBには色情報を保存しない）。

---

## 4. APIエンドポイント設計

フロントエンドとバックエンドのやりとりを定義する。

### タスク

| メソッド | エンドポイント | 処理 |
|----------|----------------|------|
| GET | `/api/tasks` | タスク一覧を取得 |
| GET | `/api/tasks/{id}` | 指定IDのタスクを取得 |
| GET | `/api/tasks/search?q=&priority=` | 条件でタスクを絞り込み |
| POST | `/api/tasks` | タスクを新規作成（201 Created） |
| PUT | `/api/tasks/{id}` | タスクを更新（200 OK） |
| PUT | `/api/tasks/reorder` | カラム内のタスク表示順を一括更新（204 No Content） |
| DELETE | `/api/tasks/{id}` | タスクを削除（204 No Content） |

### カラム

| メソッド | エンドポイント | 処理 |
|----------|----------------|------|
| GET | `/api/columns` | カラム一覧を取得（アーカイブ除く） |
| GET | `/api/columns/archived` | アーカイブ済みカラム一覧を取得 |
| POST | `/api/columns` | カラムを新規作成（201 Created） |
| PUT | `/api/columns/reorder` | カラムの表示順を一括更新（204 No Content） |
| POST | `/api/columns/{id}/archive` | カラムをアーカイブ（204 No Content） |
| POST | `/api/columns/{id}/restore` | カラムをアーカイブから復元（204 No Content） |

### レスポンス例（GET /api/tasks）

```json
[
  {
    "id": 1,
    "columnId": 1,
    "title": "スクールの課題を終わらせる",
    "description": "第5回課題の提出",
    "priority": "HIGH",
    "position": 1,
    "dueDate": "2026-05-31",
    "labels": ["重要", "スクール"],
    "createdAt": "2026-05-18T10:00:00",
    "updatedAt": "2026-05-18T10:00:00"
  }
]
```

### リクエスト例（POST /api/tasks）

```json
{
  "columnId": 1,
  "title": "買い物する",
  "description": null,
  "priority": "LOW",
  "dueDate": null,
  "labels": ["日用品"]
}
```

### バリデーションエラー例（400 Bad Request）

```json
{
  "title": "タイトルは必須です",
  "priority": "優先度は HIGH, MEDIUM, LOW のいずれかを指定してください"
}
```

---

## 5. 技術スタック（バックエンド含む）

| レイヤー | 技術 | 役割 |
|----------|------|------|
| フロントエンド | React 19 + Vite + TypeScript | 画面の描画 |
| バックエンド | Java 21 + Spring Boot 3 | REST APIサーバー |
| データベース | PostgreSQL 17 | データの永続化 |
| ORM | Spring Data JPA (Hibernate) | JavaからDBを操作する |
| コンテナ | Docker / docker-compose | DB環境の再現 |
| バージョン管理 | Git / GitHub | コード管理 |

### なぜこの構成か

- **Spring Boot**：Java REST APIの業界標準。アノテーション中心で設定が少なく始めやすい
- **PostgreSQL**：業界標準のリレーショナルDB。無料で使えて実績が豊富
- **Spring Data JPA**：SQLを最小限に抑えてDBを操作できる。エンティティクラスとテーブルを対応付ける

---

## 6. フロントエンドコンポーネント一覧

### 主要コンポーネント

| コンポーネント | ファイル | 役割 |
|---|---|---|
| App | `src/App.tsx` | ルートコンポーネント。全状態管理・API通信・イベントハンドリング |
| Column | `src/components/Column.tsx` | カンバンの列（カード一覧・ドロップゾーン） |
| TaskCard | `src/components/TaskCard.tsx` | タスクカード（ドラッグ対応・期限表示・ラベル表示） |
| TaskModal | `src/components/TaskModal.tsx` | タスク作成・編集モーダル |
| StatsPanel | `src/components/StatsPanel.tsx` | 上部統計バー（タスク数・累計完了数表示） |
| WeatherPanel | `src/components/WeatherPanel.tsx` | 気象データ取得・集中力スコア表示 |

### 達成エフェクト関連コンポーネント

| コンポーネント | ファイル | 役割 |
|---|---|---|
| CelebrationBanner | `src/components/CelebrationBanner.tsx` | Lv.2（5の倍数）の星シャワー＋バナー演出（2.5秒自動消滅） |
| NightOverlay | `src/components/NightOverlay.tsx` | Lv.3（10の倍数）の夜空オーバーレイ（星160個・流れ星5本、5秒自動消滅） |
| EffectSettingsModal | `src/components/EffectSettingsModal.tsx` | 達成エフェクト設定モーダル（ON/OFF・リセット・自動リセット日数） |

### ユーティリティ

| ファイル | 役割 |
|---|---|
| `src/utils/celebration.ts` | エフェクト制御ロジック。`triggerCelebration(level)`・`getCelebrationLevel(count)`・`incrementCompletionCount()`・`resetCompletionCount()` を提供 |

### localStorage キー一覧（フロントエンド管理データ）

| キー | 型 | 説明 |
|---|---|---|
| `taskboard_completions` | number | 累計完了タスク数 |
| `taskboard_celebration_enabled` | `"true"` / `"false"` | エフェクトON/OFF |
| `taskboard_reset_days` | number | 自動リセット間隔（日） |
| `taskboard_reset_date` | YYYY-MM-DD | 次回自動リセット日 |
| `label_colors` | JSON | ラベルの色設定 |
