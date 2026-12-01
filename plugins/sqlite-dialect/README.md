# SQLite 方言プラグイン (`sqlite-dialect`)

## 1. プラグイン概要
`sqlite-dialect` は、`dbml-editor-v2` に対して **SQLite** の方言（Dialect）、`STRICT` / `WITHOUT ROWID` 等の物理メタデータ属性、SQLite DDL のインポート・エクスポート、および SQLite の `ALTER TABLE` 制限に対応したテーブル再作成マイグレーション SQL 生成機能を提供する拡張プラグインです。

| 項目 | 内容 |
| :--- | :--- |
| **プラグイン ID** | `sqlite-dialect` |
| **パッケージ名** | `sqlite-dialect-1.0.1.zip` |
| **バージョン** | `1.0.1` |
| **提供機能 (`capabilities`)** | `dialect`, `metadata`, `importer`, `exporter`, `migration` |
| **必須ライブラリ (`requires`)** | `["ejs"]` |

---

## 2. このプラグインが提供する機能

### 2.1. SQLite 方言 (`sqlite`) とバリデーションルール
- **識別子の最大長**: 制限なし
- **自動大文字変換**: 無効（入力ケースを保持）
- **データ型サジェスト**: `INTEGER`, `TEXT`, `REAL`, `BLOB`, `NUMERIC`, `BOOLEAN`, `DATE`, `DATETIME`, `VARCHAR`, `DECIMAL`
- **新規カラム追加時のデフォルト型**: `TEXT`（主キー時は `INTEGER`）
- **SQLite 予約語チェック**: 予約語と衝突する識別子の警告表示

### 2.2. 物理メタデータ属性 (`scope: 'dialect'`, `targetDialect: 'sqlite'`)

#### テーブルレベル属性 (`tableAttributes`)
| 属性キー (`key`) | 型 | デフォルト値 | 説明 |
| :--- | :--- | :--- | :--- |
| `strict` | `boolean` | `false` | `STRICT` テーブルオプションを有効化（厳密な型チェックを強制） |
| `without_rowid` | `boolean` | `false` | `WITHOUT ROWID` テーブルオプションを有効化（主キーによるクラスタ化インデックス構成） |

### 2.3. SQLite DDL インポーター (`importer`)
- `PRAGMA` 文を前処理で除去し、`CREATE TABLE` 内の `AUTOINCREMENT`、インライン `FOREIGN KEY`、テーブル末尾の `STRICT` / `WITHOUT ROWID` 句を解析して `Metadata Table` に自動反映します。
- `--` 形式のテーブルコメント・カラムコメントを抽出し、DBML の `Note` / 論理名として取り込みます。

### 2.4. SQLite DDL エクスポーター (`exporter`)
- `ejs` テンプレート（`ddl-template.js`）を使用し、`PRAGMA foreign_keys = ON;`、`INTEGER PRIMARY KEY AUTOINCREMENT`、インライン `FOREIGN KEY` 制約、`STRICT` / `WITHOUT ROWID` オプション、`--` コメント出力、`CREATE INDEX` を含む SQLite DDL を生成します。

### 2.5. SQLite マイグレーション SQL 生成エンジン (`migrationGenerator`)
SQLite では `ALTER TABLE` による制約・カラム変更が制限されているため、`RECREATE_TABLE` 時（および `MODIFY` 等）に以下の 3 ステップ構成で安全なテーブル再作成マイグレーション SQL を生成します。
- `01_backup_and_recreate_<tbl>.sql`: `PRAGMA foreign_keys = OFF;` および `BEGIN TRANSACTION;` の実行後、旧テーブルを退避リネーム（`ALTER TABLE ... RENAME TO ...`）し、新定義テーブルを作成（`INTEGER PRIMARY KEY AUTOINCREMENT`, インライン `FOREIGN KEY`, `STRICT` / `WITHOUT ROWID` 対応）
- `02_data_copy_<tbl>.sql`: 退避テーブルから新テーブルへのデータ移行（`INSERT INTO ... SELECT ... FROM ...`、追加カラムはデフォルト値または `<<値をセット>>` を出力）
- `03_indexes_and_cleanup_<tbl>.sql`: 非PKインデックスの再作成、退避テーブルの削除（`DROP TABLE IF EXISTS`）、`COMMIT;` および `PRAGMA foreign_keys = ON;`

---

## 3. パッケージ構成
```text
sqlite-dialect/
├── README.md                 # 本ドキュメント（プラグイン説明書）
├── plugin.json               # プラグインマニフェスト
├── index.js                  # エントリポイント
├── config.js                 # SQLite ルール・物理属性定義
├── importer.js               # SQLite DDL インポーター
├── exporter.js               # SQLite DDL エクスポーター (ejs 使用)
├── ddl-template.js           # EJS 出力テンプレート
├── migration-generator.js    # SQLite マイグレーション SQL 生成器
└── locales/
    ├── en.json               # 英語翻訳リソース
    └── ja.json               # 日本語翻訳リソース
```

---

## 4. 動作要件・インストール方法
1. **必須ライブラリ**: 本体側（`context.libs`）に `ejs` が登録されている必要があります。
2. **ビルド・インストール**: `node dbml-editor-plugin/scripts/build.mjs sqlite-dialect`（または `npm --prefix dbml-editor-plugin run build:all`）で生成した ZIP を `dbml-editor-v2/plugins/` に配置します（または `npm --prefix dbml-editor-plugin run deploy:all` を実行）。
3. **アンインストール**: `dbml-editor-v2/plugins/sqlite-dialect-1.0.1.zip` を削除します。

---

## 更新履歴 (Change Log)

### v1.0.1 (2026-12-01)
- 多言語化漏れの修正（インポートオプション・属性選択肢・進捗/エラーメッセージの英語表示対応）

### v1.0.0 (2026-12-01)
- 初回リリース
