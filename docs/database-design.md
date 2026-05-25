# データベース設計書

## タスク管理アプリ（Trello風）

| 項目 | 内容 |
|------|------|
| 作成日 | 2026-05-11 |
| バージョン | 2.0 |
| 作成者 | yusu |
| ステータス | 更新中 |

---

## 改訂履歴

| バージョン | 日付 | 変更者 | 変更内容 |
|-----------|------|--------|---------|
| 1.0 | 2026-05-11 | yusu | 初版作成（columns/cards 構成） |
| 2.0 | 2026-05-18 | yusu | 実装に合わせて tasks/task_labels 構成に更新 |
| 3.0 | 2026-05-25 | yusu | board_columns テーブル追加・status→column_id・position を正式稼働に更新 |

---

## 1. テーブル一覧

> **現在の実装**（Spring Boot + JPA による自動生成）

| テーブル | 日本語名 | 説明 |
|----------|----------|------|
| board_columns | カラム | ボードの列（リスト）。名前・表示順・アーカイブ状態を持つ |
| tasks | タスク | カード1枚のデータ。どのカラムに属するかを `column_id` で管理する |
| task_labels | タスクラベル | 1つのタスクに複数のラベル文字列を紐付ける |

---

## 2. ER図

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
        bigint      id          PK  "自動採番（1, 2, 3...）"
        bigint      column_id   FK  "所属カラム（board_columns.id）"
        varchar     title           "タスク名（必須・255文字以内）"
        text        description     "説明文（任意）"
        varchar     priority        "優先度: HIGH / MEDIUM / LOW（デフォルト MEDIUM）"
        integer     position        "カラム内の表示順"
        date        due_date        "期限日（任意）"
        timestamp   created_at      "作成日時（INSERT時に自動設定）"
        timestamp   updated_at      "更新日時（UPDATE時に自動更新）"
    }

    task_labels {
        bigint  task_id     FK  "どのタスクに属するか（tasks.id）"
        varchar label           "ラベル文字列（例: 重要）"
    }

    board_columns ||--o{ tasks : "1つのカラムに複数のタスクが属する"
    tasks ||--o{ task_labels : "1つのタスクに複数のラベルを付けられる"
```

---

## 3. テーブル詳細

### board_columns（カラム）

| カラム名 | 型 | 必須 | デフォルト | 説明 |
|----------|----|------|-----------|------|
| id | BIGSERIAL | ✓ | 自動採番 | 主キー |
| name | VARCHAR(255) | ✓ | — | カラム名 |
| position | INTEGER | | NULL | ボード上の表示順 |
| accent_color | VARCHAR | | NULL | ヘッダー部分の色（任意） |
| archived_at | TIMESTAMP | | NULL | アーカイブ日時（NULL = 表示中） |
| created_at | TIMESTAMP | | 自動設定 | 作成日時 |

### tasks（タスク）

| カラム名 | 型 | 必須 | デフォルト | 説明 |
|----------|----|------|-----------|------|
| id | BIGSERIAL | ✓ | 自動採番 | 主キー |
| column_id | BIGINT | | NULL | 所属カラム（board_columns.id） |
| title | VARCHAR(255) | ✓ | — | タスク名 |
| description | TEXT | | NULL | 説明文 |
| priority | VARCHAR | | MEDIUM | 優先度（HIGH / MEDIUM / LOW） |
| position | INTEGER | | NULL | カラム内の表示順 |
| due_date | DATE | | NULL | 期限日 |
| created_at | TIMESTAMP | | 自動設定 | 作成日時（`@PrePersist` で設定） |
| updated_at | TIMESTAMP | | 自動更新 | 更新日時（`@PreUpdate` で更新） |

> **BIGSERIAL とは？** PostgreSQL がレコードを追加するたびに自動で 1, 2, 3... と番号を振ってくれる型。Java側では `Long` 型として扱う。

### task_labels（タスクラベル）

| カラム名 | 型 | 必須 | 説明 |
|----------|----|------|------|
| task_id | BIGINT | ✓ | 外部キー（tasks.id） |
| label | VARCHAR | ✓ | ラベル文字列（例: 重要） |

> `task_labels` は JPA の `@ElementCollection` により自動生成される。
> ラベルはアプリの固有マスタを持たず、文字列として直接保存する。

---

## 4. インデックス・制約

| テーブル | 制約 | 内容 |
|----------|------|------|
| board_columns | PRIMARY KEY | id |
| board_columns | NOT NULL | name |
| tasks | PRIMARY KEY | id |
| tasks | NOT NULL | title |
| task_labels | FOREIGN KEY | task_id → tasks(id)、タスク削除時にラベルも連動削除 |

---

## 5. ラベルの色管理について

ラベルの色情報はDBには保存しない。フロントエンドの `localStorage` で `{ ラベル名: パレットindex }` の形で管理する。

```
localStorage["taskboard_label_colors"] = { "重要": 0, "スクール": 2 }
```

理由：ラベルは文字列として自由に追加できるため、DBにラベルマスタテーブルを持たない設計にした。色はUI側のみで完結させ、バックエンドとの通信を減らしている。

---

## 6. APIエンドポイント設計（実装済み）

詳細は [design.md - 4. APIエンドポイント設計](./design.md) を参照。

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
