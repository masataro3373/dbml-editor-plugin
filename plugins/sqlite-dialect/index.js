// 日本語コメント: SQLite 方言プラグイン エントリポイント (plugins/sqlite-dialect/index.js)
// SQLite の方言登録、物理メタデータ属性登録 (STRICT / WITHOUT ROWID)、DDLインポーター/エクスポーター、マイグレーション生成エンジンを提供します。

import { sqliteConfig, sqliteMetadataDef } from './config.js';
import { createSqliteImporter } from './importer.js';
import { createSqliteExporter } from './exporter.js';
import { generateSqliteMigrationScripts } from './migration-generator.js';

export default {
  async activate(context) {
    const { BaseDialect } = context.api;
    const ejs = context.libs?.ejs;

    class SqliteDialect extends BaseDialect {
      constructor(config) {
        super(config);
        this.importer = createSqliteImporter(config, context);
        this.exporter = createSqliteExporter(config, ejs, context);
        this.migrationGenerator = (diffResult, targetTableNames, options) => {
          return generateSqliteMigrationScripts(diffResult, targetTableNames, config, options);
        };
      }
    }

    context.dialects.register(new SqliteDialect(sqliteConfig));
    context.metadata.registerAttributes(sqliteMetadataDef);
  },
};
