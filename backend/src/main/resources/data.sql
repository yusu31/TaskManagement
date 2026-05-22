-- カラムの初期データ（未着手 / 進行中 / 完了）
INSERT INTO board_columns (id, name, position, created_at)
VALUES
(1, '未着手', 1, NOW()),
(2, '進行中', 2, NOW()),
(3, '完了',   3, NOW())
ON CONFLICT (id) DO NOTHING;

SELECT setval('board_columns_id_seq', (SELECT MAX(id) FROM board_columns));

-- タスクの初期データ
INSERT INTO tasks (id, title, description, priority, column_id, position, due_date, created_at, updated_at)
VALUES
(1, 'Spring Boot 環境構築', 'Spring Boot + PostgreSQL の開発環境をセットアップする', 'HIGH',   3, 1, '2026-05-01', NOW(), NOW()),
(2, 'Read API 実装',        'GET /api/tasks と GET /api/tasks/{id} を実装する',         'HIGH',   2, 2, '2026-05-15', NOW(), NOW()),
(3, 'Create API 実装',      'POST /api/tasks を実装する',                               'MEDIUM', 1, 3, '2026-05-30', NOW(), NOW()),
(4, 'Update API 実装',      'PUT /api/tasks/{id} を実装する',                           'MEDIUM', 1, 4, '2026-06-10', NOW(), NOW()),
(5, 'Delete API 実装',      'DELETE /api/tasks/{id} を実装する',                        'LOW',    1, 5, '2026-06-20', NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

SELECT setval('tasks_id_seq', (SELECT MAX(id) FROM tasks));

-- キャリアキャラクターの初期データ（シングルユーザー・id=1固定）
INSERT INTO career_characters (id, total_exp, level, career_path,
  completed_high_count, completed_medium_count, completed_low_count, created_at, updated_at)
VALUES (1, 0, 1, 'NEUTRAL', 0, 0, 0, NOW(), NOW())
ON CONFLICT (id) DO NOTHING;
