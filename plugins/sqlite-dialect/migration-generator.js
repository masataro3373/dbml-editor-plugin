// 日本語コメント: SQLite マイグレーション SQL 生成器 (plugins/sqlite-dialect/migration-generator.js)
// SQLite の ALTER TABLE 制限に対応し、テーブル再作成手順 (PRAGMA foreign_keys = OFF -> 退避 -> 再作成 -> データ移行 -> インデックス再作成 -> 退避削除 -> PRAGMA foreign_keys = ON) を生成します。

function formatSqlDefault(val, dataType) {
  if (val === undefined || val === null) return '';
  const raw = (typeof val === 'object' && val !== null && 'value' in val) ? val.value : val;
  if (raw === undefined || raw === null || String(raw).trim() === '') return '';

  const strVal = String(raw).trim();
  if (strVal.startsWith("'") && strVal.endsWith("'")) {
    return strVal;
  }
  const typeStr = typeof dataType === 'string' ? dataType : (dataType ? (dataType.type_name || '') : '');
  const isStringType = /^(TEXT|VARCHAR|CHAR|CLOB)/i.test(typeStr.trim());
  if (isStringType) {
    return "'" + strVal.replace(/'/g, "''") + "'";
  }
  const lower = strVal.toLowerCase();
  if (['true', 'false'].includes(lower)) return lower === 'true' ? '1' : '0';
  if (lower === 'null') return 'NULL';
  if (/^(current_timestamp|current_date|current_time|datetime\(|date\()/i.test(lower) || strVal.endsWith(')') || strVal.startsWith('(')) {
    return strVal;
  }
  if (!isNaN(Number(strVal))) return strVal;
  return "'" + strVal.replace(/'/g, "''") + "'";
}

function isBoolTrue(val) {
  return val === true || val === 'true' || val === 1 || val === '1';
}

function extractPrimaryKeyInfo(tbl, fields = [], tableName = '') {
  let pkCols = [];
  let pkName = `PK_${tableName.toUpperCase()}`;
  const pkIndex = tbl.indexes ? tbl.indexes.find(idx => idx.pk || idx.type === 'primary') : null;
  if (pkIndex) {
    pkName = (pkIndex.name || pkName).replace(/["`]/g, '');
    const rawPkCols = pkIndex.columns || pkIndex.fields || [];
    pkCols = rawPkCols.map(c => (typeof c === 'object' ? (c.value || c.name || '') : String(c)).replace(/["`]/g, '').trim()).filter(Boolean);
  } else {
    pkCols = fields.filter(f => f.pk).map(f => f.name.replace(/["`]/g, '').trim());
  }
  return { pkCols, pkName };
}

function extractIndexColumns(idx) {
  if (!idx) return [];
  return (idx.columns || idx.fields || []).map(c => {
    const colName = (typeof c === 'object' && c !== null) ? (c.name || c.value || '') : String(c || '');
    const clean = colName.replace(/["`]/g, '').trim();
    return clean ? `"${clean}"` : null;
  }).filter(Boolean);
}

function buildInlineFkClause(currentTableName, fk) {
  if (!fk || !fk.toTable) return '';
  const fromTbl = (fk.fromTable || currentTableName).replace(/["`]/g, '');
  const toTbl = fk.toTable.replace(/["`]/g, '');
  const fromCols = (fk.fromCols || []).map(c => `"${(typeof c === 'object' ? (c.name || c.value || '') : String(c)).replace(/["`]/g, '').trim()}"`).filter(c => c !== '""');
  if (fromCols.length === 0) return '';
  const rawToCols = (fk.toCols && fk.toCols.length > 0) ? fk.toCols : fk.fromCols;
  const toCols = rawToCols.map(c => `"${(typeof c === 'object' ? (c.name || c.value || '') : String(c)).replace(/["`]/g, '').trim()}"`).filter(c => c !== '""');
  const fkName = (fk.name || `FK_${fromTbl}_${fromCols.map(c => c.replace(/"/g, '')).join('_')}`).replace(/["`]/g, '');
  const onDelete = fk.onDelete ? ` ON DELETE ${String(fk.onDelete).toUpperCase().trim()}` : '';
  const onUpdate = fk.onUpdate ? ` ON UPDATE ${String(fk.onUpdate).toUpperCase().trim()}` : '';
  return `  CONSTRAINT "${fkName}" FOREIGN KEY (${fromCols.join(', ')}) REFERENCES "${toTbl}" (${toCols.join(', ')})${onDelete}${onUpdate}`;
}

function buildSqliteCreateTableSql(tableName, tbl, alignedFks = []) {
  const fields = tbl.fields || tbl.columns || [];
  const custom = tbl.custom || {};
  const { pkCols, pkName } = extractPrimaryKeyInfo(tbl, fields, tableName);
  const inlineAutoIncCol = (pkCols.length === 1) ? fields.find(f => f.name === pkCols[0] && f.increment) : null;

  const lines = [];
  for (const f of fields) {
    let typeStr = (f.type || f.dataType || 'TEXT').toString().trim();
    const isInlineAutoInc = inlineAutoIncCol && inlineAutoIncCol.name === f.name;
    if (isInlineAutoInc && /^(INT|INTEGER|BIGINT|SMALLINT|TINYINT|MEDIUMINT)/i.test(typeStr)) {
      typeStr = 'INTEGER';
    }
    if (isInlineAutoInc) {
      lines.push(`  "${f.name}" ${typeStr} PRIMARY KEY AUTOINCREMENT`);
    } else {
      const notNull = (f.not_null || f.notNull || f.pk) ? ' NOT NULL' : '';
      const rawDefVal = (f.dbdefault !== null && f.dbdefault !== undefined && f.dbdefault !== '')
        ? f.dbdefault
        : (f.default !== undefined ? f.default : '');
      const formattedDef = formatSqlDefault(rawDefVal, typeStr);
      const defClause = formattedDef ? ` DEFAULT ${formattedDef}` : '';
      lines.push(`  "${f.name}" ${typeStr}${notNull}${defClause}`);
    }
  }

  if (pkCols.length > 0 && !inlineAutoIncCol) {
    lines.push(`  CONSTRAINT "${pkName}" PRIMARY KEY (${pkCols.map(c => `"${c}"`).join(', ')})`);
  }

  const fkSet = new Set();
  for (const pair of alignedFks) {
    if (['ADDED', 'MODIFIED', 'UNCHANGED'].includes(pair.status) && pair.newFk) {
      const clause = buildInlineFkClause(tableName, pair.newFk);
      if (clause && !fkSet.has(clause)) {
        fkSet.add(clause);
        lines.push(clause);
      }
    }
  }

  const opts = [];
  if (isBoolTrue(custom.without_rowid)) opts.push('WITHOUT ROWID');
  if (isBoolTrue(custom.strict)) opts.push('STRICT');
  const optsClause = opts.length > 0 ? ` ${opts.join(', ')}` : '';

  return `CREATE TABLE "${tableName}" (\n${lines.join(',\n')}\n)${optsClause};`;
}

export function generateSqliteMigrationScripts(diffResult, targetTableNames = [], dialectConfig = {}, options = {}) {
  const result = {};
  if (!diffResult || !Array.isArray(diffResult.tables)) return result;

  const targetSet = new Set(targetTableNames.map(n => n.toLowerCase()));
  const timestamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);

  for (const tableDiff of diffResult.tables) {
    const tableName = tableDiff.name || '';
    if (targetTableNames.length > 0 && !targetSet.has(tableName.toLowerCase())) continue;

    const tblLower = tableName.toLowerCase();
    const scripts = [];
    const mode = tableDiff.migrationMode || tableDiff.status;

    if (mode === 'CREATE' || mode === 'ADD') {
      const newTbl = tableDiff.newTable || {};
      const createSql = buildSqliteCreateTableSql(tableName, newTbl, tableDiff.alignedFks || []);
      scripts.push({
        filename: `01_create_table_${tblLower}.sql`,
        content: `-- 新規テーブル作成: ${tableName}\nPRAGMA foreign_keys = ON;\n\n${createSql}\n`,
      });

      const idxLines = [];
      for (const idx of (newTbl.indexes || [])) {
        if (!idx.pk && idx.type !== 'primary') {
          const cols = extractIndexColumns(idx);
          if (cols.length > 0) {
            const uq = idx.unique ? 'UNIQUE ' : '';
            idxLines.push(`CREATE ${uq}INDEX "${idx.name || `IDX_${tableName}`}" ON "${tableName}" (${cols.join(', ')});`);
          }
        }
      }
      if (idxLines.length > 0) {
        scripts.push({
          filename: `02_create_indexes_${tblLower}.sql`,
          content: `-- インデックス作成: ${tableName}\n${idxLines.join('\n')}\n`,
        });
      }
    } else if (mode === 'INDEX_ONLY') {
      const oldTbl = tableDiff.oldTable || {};
      const newTbl = tableDiff.newTable || {};
      const alignedIndexes = tableDiff.alignedIndexes || [];
      const dropIdxLines = [];
      const createIdxLines = [];

      for (const pair of alignedIndexes) {
        if (pair.status === 'DROPPED' || pair.status === 'MODIFIED') {
          const oldName = (pair.oldIdx?.name || pair.name || '').replace(/["`]/g, '').trim();
          if (oldName) dropIdxLines.push(`DROP INDEX IF EXISTS "${oldName}";`);
        }
        if (pair.status === 'ADDED' || pair.status === 'MODIFIED') {
          if (pair.newIdx && !pair.newIdx.pk && pair.newIdx.type !== 'primary') {
            const cols = extractIndexColumns(pair.newIdx);
            if (cols.length > 0) {
              const uq = pair.newIdx.unique ? 'UNIQUE ' : '';
              const newName = (pair.newIdx.name || `IDX_${tableName}`).replace(/["`]/g, '').trim();
              createIdxLines.push(`CREATE ${uq}INDEX "${newName}" ON "${tableName}" (${cols.join(', ')});`);
            }
          }
        }
      }
      // alignedIndexes が空の場合のフォールバック
      if (dropIdxLines.length === 0 && createIdxLines.length === 0) {
        for (const idx of (oldTbl.indexes || [])) {
          if (!idx.pk && idx.type !== 'primary' && idx.name) {
            dropIdxLines.push(`DROP INDEX IF EXISTS "${idx.name.replace(/["`]/g, '').trim()}";`);
          }
        }
        for (const idx of (newTbl.indexes || [])) {
          if (!idx.pk && idx.type !== 'primary') {
            const cols = extractIndexColumns(idx);
            if (cols.length > 0) {
              const uq = idx.unique ? 'UNIQUE ' : '';
              createIdxLines.push(`CREATE ${uq}INDEX "${idx.name || `IDX_${tableName}`}" ON "${tableName}" (${cols.join(', ')});`);
            }
          }
        }
      }

      const lines = [
        `-- SQLite インデックス更新: ${tableName}`,
        ...dropIdxLines,
        ...createIdxLines,
      ];
      scripts.push({
        filename: `01_update_indexes_${tblLower}.sql`,
        content: lines.join('\n') + '\n',
      });
    } else if (['RECREATE_TABLE', 'ALTER_INPLACE', 'FK_ONLY', 'ATTR_ONLY', 'MODIFY'].includes(mode) || tableDiff.status === 'MODIFY') {
      const oldTbl = tableDiff.oldTable || {};
      const newTbl = tableDiff.newTable || {};
      const oldFields = oldTbl.fields || oldTbl.columns || [];
      const newFields = newTbl.fields || newTbl.columns || [];
      const backupTableName = `${tableName}_OLD_${timestamp}`;
      const createSql = buildSqliteCreateTableSql(tableName, newTbl, tableDiff.alignedFks || []);

      // Step 1: 外部キー検査OFF -> トランザクション開始 -> 旧テーブル退避 -> 新テーブル作成
      scripts.push({
        filename: `01_backup_and_recreate_${tblLower}.sql`,
        content: [
          `-- SQLite テーブル再作成 Step 1: 退避＆新テーブル作成 (${tableName})`,
          `PRAGMA foreign_keys = OFF;`,
          `BEGIN TRANSACTION;`,
          ``,
          `ALTER TABLE "${tableName}" RENAME TO "${backupTableName}";`,
          ``,
          createSql,
          ``,
        ].join('\n'),
      });

      // Step 2: データ移行
      const oldColNames = new Set(oldFields.map(f => f.name.toLowerCase()));
      const hasCommonCol = newFields.some(nf => oldColNames.has(nf.name.toLowerCase()));
      if (newFields.length > 0 && hasCommonCol) {
        const insertColsMultiline = newFields.map(nf => `  "${nf.name}"`).join(',\n');
        const selectExprsMultiline = newFields.map(nf => {
          if (oldColNames.has(nf.name.toLowerCase())) {
            return `  "${nf.name}"`;
          }
          const typeStr = nf.type || nf.dataType || '';
          const rawDefVal = (nf.dbdefault !== null && nf.dbdefault !== undefined && nf.dbdefault !== '')
            ? nf.dbdefault
            : (nf.default !== undefined ? nf.default : '');
          const formattedDef = formatSqlDefault(rawDefVal, typeStr);
          if (formattedDef) {
            return `  ${formattedDef} /* 追加カラム "${nf.name}" のデフォルト値 */`;
          }
          const notNullNote = (nf.not_null || nf.notNull || nf.pk) ? ' NOT NULL' : '';
          return `  <<値をセット>> /* 追加カラム "${nf.name}" ${typeStr}${notNullNote} */`;
        }).join(',\n');

        scripts.push({
          filename: `02_data_copy_${tblLower}.sql`,
          content: `-- SQLite テーブル再作成 Step 2: データ移行 (${tableName})\nINSERT INTO "${tableName}" (\n${insertColsMultiline}\n)\nSELECT\n${selectExprsMultiline}\nFROM "${backupTableName}";\n`,
        });
      } else {
        scripts.push({
          filename: `02_data_copy_${tblLower}.sql`,
          content: `-- SQLite テーブル再作成 Step 2: データ移行 (${tableName})\n-- 移行対象となる共通カラムが存在しません\n`,
        });
      }

      // Step 3: インデックス再作成 -> 退避テーブル削除 -> COMMIT -> 外部キー検査ON
      const idxLines = [];
      for (const idx of (newTbl.indexes || [])) {
        if (!idx.pk && idx.type !== 'primary') {
          const cols = extractIndexColumns(idx);
          if (cols.length > 0) {
            const uq = idx.unique ? 'UNIQUE ' : '';
            idxLines.push(`CREATE ${uq}INDEX "${idx.name || `IDX_${tableName}`}" ON "${tableName}" (${cols.join(', ')});`);
          }
        }
      }
      scripts.push({
        filename: `03_indexes_and_cleanup_${tblLower}.sql`,
        content: [
          `-- SQLite テーブル再作成 Step 3: インデックス再作成・退避削除・確定 (${tableName})`,
          ...(idxLines.length > 0 ? idxLines : ['-- 再作成する非PKインデックスなし']),
          ``,
          `DROP TABLE IF EXISTS "${backupTableName}";`,
          `COMMIT;`,
          `PRAGMA foreign_keys = ON;`,
          ``,
        ].join('\n'),
      });
    } else if (mode === 'DROP') {
      scripts.push({
        filename: `01_drop_table_${tblLower}.sql`,
        content: `-- テーブル削除: ${tableName}\nDROP TABLE IF EXISTS "${tableName}";\n`,
      });
    }

    if (scripts.length > 0) {
      result[tableName] = scripts;
    }
  }

  return result;
}
