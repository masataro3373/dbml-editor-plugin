// 日本語コメント: SQLite 方言設定 (plugins/sqlite-dialect/config.js)
// SQLite の方言仕様および物理メタデータ属性定義 (WITHOUT ROWID / STRICT) を提供します。

export const sqliteMetadataDef = {
  projectAttributes: [],
  tableAttributes: [
    {
      key: 'strict',
      labelKey: 'attributes.strict',
      type: 'boolean',
      default: false,
      showBadge: true,
      scope: 'dialect',
      targetDialect: 'sqlite',
      group: 'physical',
    },
    {
      key: 'without_rowid',
      labelKey: 'attributes.withoutRowid',
      type: 'boolean',
      default: false,
      showBadge: true,
      scope: 'dialect',
      targetDialect: 'sqlite',
      group: 'physical',
    },
  ],
  columnAttributes: [],
};

export const sqliteConfig = {
  id: 'sqlite',
  displayName: 'SQLite',
  dbmlDatabaseType: 'SQLite',
  dbmlCoreType: 'sqlite',
  maxIdentifierLength: Infinity,
  supportsIdentity: true,
  namingRules: {
    autoConvertUpper: false,
  },
  getDefaultColumnType(isPk = false) {
    return isPk ? 'INTEGER' : 'TEXT';
  },
  dataTypes: [
    { name: 'INTEGER' },
    { name: 'TEXT' },
    { name: 'REAL' },
    { name: 'BLOB' },
    { name: 'NUMERIC' },
    { name: 'BOOLEAN' },
    { name: 'DATE' },
    { name: 'DATETIME' },
    { name: 'VARCHAR', hasLength: true, defaultLength: 255 },
    { name: 'DECIMAL', hasPrecision: true, hasScale: true },
  ],
  reservedWords: new Set([
    'ABORT', 'ACTION', 'ADD', 'AFTER', 'ALL', 'ALTER', 'ALWAYS', 'ANALYZE', 'AND', 'AS', 'ASC',
    'ATTACH', 'AUTOINCREMENT', 'BEFORE', 'BEGIN', 'BETWEEN', 'BY', 'CASCADE', 'CASE', 'CAST',
    'CHECK', 'COLLATE', 'COLUMN', 'COMMIT', 'CONFLICT', 'CONSTRAINT', 'CREATE', 'CROSS',
    'CURRENT', 'CURRENT_DATE', 'CURRENT_TIME', 'CURRENT_TIMESTAMP', 'DATABASE', 'DEFAULT',
    'DEFERRABLE', 'DEFERRED', 'DELETE', 'DESC', 'DETACH', 'DISTINCT', 'DO', 'DROP', 'EACH',
    'ELSE', 'END', 'ESCAPE', 'EXCEPT', 'EXCLUDE', 'EXCLUSIVE', 'EXISTS', 'EXPLAIN', 'FAIL',
    'FILTER', 'FIRST', 'FOLLOWING', 'FOR', 'FOREIGN', 'FROM', 'FULL', 'GENERATED', 'GLOB',
    'GROUP', 'GROUPS', 'HAVING', 'IF', 'IGNORE', 'IMMEDIATE', 'IN', 'INDEX', 'INDEXED',
    'INITIALLY', 'INNER', 'INSERT', 'INSTEAD', 'INTERSECT', 'INTO', 'IS', 'ISNULL', 'JOIN',
    'KEY', 'LAST', 'LEFT', 'LIKE', 'LIMIT', 'MATCH', 'MATERIALIZED', 'NATURAL', 'NO', 'NOT',
    'NOTHING', 'NOTNULL', 'NULL', 'NULLS', 'OF', 'OFFSET', 'ON', 'OR', 'ORDER', 'OTHERS',
    'OUTER', 'OVER', 'PARTITION', 'PLAN', 'PRAGMA', 'PRECEDING', 'PRIMARY', 'QUERY', 'RAISE',
    'RANGE', 'RECURSIVE', 'REFERENCES', 'REGEXP', 'REINDEX', 'RELEASE', 'RENAME', 'REPLACE',
    'RESTRICT', 'RETURNING', 'RIGHT', 'ROLLBACK', 'ROW', 'ROWS', 'SAVEPOINT', 'SELECT', 'SET',
    'STRICT', 'TABLE', 'TEMP', 'TEMPORARY', 'THEN', 'TIES', 'TO', 'TRANSACTION', 'TRIGGER',
    'UNBOUNDED', 'UNION', 'UNIQUE', 'UPDATE', 'USING', 'VACUUM', 'VALUES', 'VIEW', 'VIRTUAL',
    'WHEN', 'WHERE', 'WINDOW', 'WITH', 'WITHOUT',
  ]),
};
