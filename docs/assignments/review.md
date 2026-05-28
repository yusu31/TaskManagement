# AIレビュー結果（Claude / Claude Code）

**対象プロジェクト:** TaskManagement（Spring Boot + React/TypeScript）  
**レビュー日:** 2026-05-28

---

## 良い点

### バックエンド

- **レイヤー分離が適切**: Controller / Service / Repository の責任がきれいに分かれている
- **HTTPステータスコードが正しい**: POST → 201 Created（Locationヘッダー付き）、DELETE → 204 No Content、未検索 → 404 Not Found
- **バリデーションが実装されている**: `@NotBlank` `@Size` `@NotNull` + `@Valid` で入力チェックを行っている
- **例外の一元管理**: `@RestControllerAdvice` で全コントローラーの例外を統一処理している
- **N+1対策が実装されている**: `@ElementCollection` に `@BatchSize(size = 100)` を設定している
- **トランザクション管理が正しい**: Service クラスに `@Transactional(readOnly = true)` を付け、書き込みメソッドだけ `@Transactional` でオーバーライドしている
- **コンストラクタインジェクション**: `@Autowired` ではなくコンストラクタで依存注入している（Springの推奨方式）
- **Enum永続化が正しい**: `@Enumerated(EnumType.STRING)` で文字列として保存している

### フロントエンド

- **カスタムフックで関心分離**: `useTaskData` `useTaskActions` などにロジックが分離されており、コンポーネントがスリムに保たれている
- **メモリリーク対策**: `useEffect` 内に `cancelled` フラグを設けてアンマウント時の setState を防いでいる
- **パフォーマンス最適化**: `useMemo` でフィルタリング結果・ラベルカラーマップをメモ化している

---

## 改善できる点

### 1. `updateTask` で `prevColumnId` が使われていない

`TaskService.java:77`

```java
Long prevColumnId = task.getColumnId(); // ← 取得しているが何もしていない
```

タスクを別カラムに移動するとき、`position` が再計算されない。カラムをまたいだ移動後にポジションが重複する可能性がある。

### 2. `reorderTasks` がN+1になっている

`TaskService.java:56-63`

タスクを1件ずつ `findById` → `save` しているため、並び替え対象が多いほどSQLが増える。`@Modifying` + `@Query` でバルク更新にするとより効率的。

### 3. CORS設定がハードコードされている

`CorsConfig.java:13`

```java
.allowedOrigins("http://localhost:5173") // ← 本番デプロイ時にここを変更する必要がある
```

`application.properties` に `app.cors.allowed-origins=http://localhost:5173` として `@Value` で読み込むと、環境ごとに切り替えやすくなる。

### 4. `Board.tsx` のPropsが20個を超えている

`Board.tsx:6-30`

コンポーネントに渡すプロパティが多くなりすぎている。React Context（`BoardContext`）を使うと、中間コンポーネントへのバケツリレーを減らせる。

### 5. フロントエンドのソート処理が不完全

`useTaskData.ts:39-45`

```typescript
if (a.columnId !== b.columnId) return 0; // ← 異なるカラムのタスクは順序不定のまま
```

`return a.columnId - b.columnId` にすることでカラム間の順序も安定する。

---

## 総評

学習段階のプロジェクトとして、**アーキテクチャの基本が正しく実装できている**。特にHTTPステータスコードの使い分け・バリデーション・例外ハンドリングの一元管理・N+1対策は、基礎を理解した上で実装されていることが伝わる。

改善点のうち「本番運用で問題になるもの」はCORSのハードコードのみ。それ以外はパフォーマンス改善や設計の洗練に関するもので、現状の機能動作に影響しない。
