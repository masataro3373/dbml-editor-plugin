// 日本語コメント: SQLite DDL エクスポート EJS テンプレート文字列 (plugins/sqlite-dialect/ddl-template.js)
// SQLite 仕様に準拠し、インライン FOREIGN KEY、INTEGER PRIMARY KEY AUTOINCREMENT、STRICT / WITHOUT ROWID を出力します。

export const ddlExportTemplate = `<% const targetTables = typeof tables !== 'undefined' && Array.isArray(tables) ? tables : (typeof table !== 'undefined' ? [table] : []); -%>
<%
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
  if (['true', 'false'].includes(lower)) {
    return lower === 'true' ? '1' : '0';
  }
  if (lower === 'null') {
    return 'NULL';
  }
  if (/^(current_timestamp|current_date|current_time|datetime\\(|date\\(|strftime\\()/i.test(lower) || strVal.endsWith(')') || strVal.startsWith('(')) {
    return strVal;
  }
  if (!isNaN(Number(strVal))) {
    return strVal;
  }
  return "'" + strVal.replace(/'/g, "''") + "'";
}

function resolveSqliteType(field) {
  const t = (field.type || field.dataType || 'TEXT').toString().trim();
  // SQLite の AUTOINCREMENT は INTEGER 型でのみ有効
  if (field.increment && /^(INT|INTEGER|BIGINT|SMALLINT|TINYINT|MEDIUMINT)/i.test(t)) {
    return 'INTEGER';
  }
  return t;
}

function formatFkAction(action) {
  if (!action) return '';
  const act = String(action).toUpperCase().trim();
  if (['CASCADE', 'RESTRICT', 'SET NULL', 'SET DEFAULT', 'NO ACTION'].includes(act)) {
    return act;
  }
  return '';
}

function getCommentText(obj, source) {
  if (!obj) return '';
  let txt = '';
  if (source === 'note') {
    txt = typeof obj.note === 'object' ? (obj.note.value || '') : (obj.note || '');
  } else if (source === 'both') {
    const logical = obj.logicalName || '';
    const note = typeof obj.note === 'object' ? (obj.note.value || '') : (obj.note || '');
    txt = (logical && note && logical !== note) ? (logical + ': ' + note) : (logical || note);
  } else {
    txt = obj.logicalName || '';
  }
  if (txt.includes('<!-- custom -->')) {
    txt = txt.split('<!-- custom -->')[0].trim();
  }
  return txt.replace(/[\\r\\n]+/g, ' ').trim();
}

function isBoolTrue(val) {
  return val === true || val === 'true' || val === 1 || val === '1';
}
-%>
PRAGMA foreign_keys = ON;

<% if (options.includeDelete && (options.deletePosition === 'top' || !options.deletePosition)) { -%>
-- ==========================================
-- DROP TABLE STATEMENTS
-- ==========================================
<% targetTables.forEach(t => { -%>
DROP TABLE IF EXISTS "<%= t.name %>";
<% }) -%>

<% } -%>
<% targetTables.forEach(t => { -%>
<% if (options.includeDelete && options.deletePosition === 'inline') { -%>
DROP TABLE IF EXISTS "<%= t.name %>";
<% } -%>
<% const tComment = options.includeComment ? getCommentText(t, options.commentSource) : ''; -%>
-- <%= t.name %><%- tComment ? ' (' + tComment + ')' : (t.logicalName ? ' (' + t.logicalName + ')' : '') %>
CREATE TABLE "<%= t.name %>" (
<% const tableCols = t.columns || t.fields || []; -%>
<% let pkCols = []; -%>
<% let pkName = 'PK_' + t.name.toUpperCase(); -%>
<% const pkIndex = t.indexes ? t.indexes.find(idx => idx.pk || idx.type === 'primary') : null; -%>
<% if (pkIndex) { -%>
<%   pkName = pkIndex.name || pkName; -%>
<%   const rawPkCols = pkIndex.columns || pkIndex.fields || []; -%>
<%   pkCols = rawPkCols.map(c => typeof c === 'object' ? (c.value || c.name || '') : String(c)).filter(Boolean); -%>
<% } else { -%>
<%   pkCols = tableCols.filter(f => f.pk).map(f => f.name); -%>
<% } -%>
<% const inlineAutoIncCol = (pkCols.length === 1) ? tableCols.find(f => f.name === pkCols[0] && f.increment) : null; -%>
<% const inlineFks = []; -%>
<% if (typeof refs !== 'undefined' && Array.isArray(refs)) { -%>
<%   refs.forEach(ref => { -%>
<%     if (ref.endpoints && ref.endpoints.length === 2) { -%>
<%       const ep1 = ref.endpoints[0]; const ep2 = ref.endpoints[1]; -%>
<%       let childEp = ep1; let parentEp = ep2; -%>
<%       if (ep2.relation === '*' || ep1.relation === '1') { childEp = ep2; parentEp = ep1; } -%>
<%       if (childEp.tableName === t.name) { inlineFks.push({ ref, childEp, parentEp }); } -%>
<%     } -%>
<%   }); -%>
<% } -%>
<% const hasTablePkConstraint = pkCols.length > 0 && !inlineAutoIncCol; -%>
<% const trailingCount = (hasTablePkConstraint ? 1 : 0) + inlineFks.length; -%>
<% tableCols.forEach((field, index) => { -%>
<%   const sqType = resolveSqliteType(field); -%>
<%   const isInlineAutoInc = inlineAutoIncCol && inlineAutoIncCol.name === field.name; -%>
<%   const rawDefVal = !isInlineAutoInc ? ((field.dbdefault !== null && field.dbdefault !== undefined && field.dbdefault !== '') ? field.dbdefault : (field.default !== undefined ? field.default : '')) : ''; -%>
<%   const formattedDefVal = formatSqlDefault(rawDefVal, sqType); -%>
<%   const cComment = options.includeComment ? getCommentText(field, options.commentSource) : ''; -%>
<%   const hasNext = index < tableCols.length - 1 || trailingCount > 0; -%>
  "<%= field.name %>" <%= sqType %><% if (isInlineAutoInc) { %> PRIMARY KEY AUTOINCREMENT<% } else { %><% if (field.not_null || field.notNull || field.pk) { %> NOT NULL<% } %><% if (formattedDefVal) { %> DEFAULT <%- formattedDefVal %><% } %><% } %><% if (hasNext) { %>,<% } %><% if (cComment) { %> -- <%= cComment %><% } %>
<% }) -%>
<% if (hasTablePkConstraint) { -%>
  CONSTRAINT "<%= pkName %>" PRIMARY KEY (<%- pkCols.map(c => '"' + c + '"').join(', ') %>)<% if (inlineFks.length > 0) { %>,<% } %>
<% } -%>
<% inlineFks.forEach((fkItem, fkIdx) => { -%>
<%   const { ref, childEp, parentEp } = fkItem; -%>
<%   const cCols = (childEp.fieldNames || []).map(f => '"' + f + '"').join(', '); -%>
<%   const pCols = (parentEp.fieldNames || []).map(f => '"' + f + '"').join(', '); -%>
<%   const fkName = ref.name || ('FK_' + childEp.tableName + '_' + (childEp.fieldNames || []).join('_')); -%>
<%   const onDel = formatFkAction(ref.onDelete); const onUpd = formatFkAction(ref.onUpdate); -%>
  CONSTRAINT "<%= fkName %>" FOREIGN KEY (<%- cCols %>) REFERENCES "<%= parentEp.tableName %>" (<%- pCols %>)<% if (onDel) { %> ON DELETE <%= onDel %><% } %><% if (onUpd) { %> ON UPDATE <%= onUpd %><% } %><% if (fkIdx < inlineFks.length - 1) { %>,<% } %>
<% }) -%>
<% const tblOpts = []; -%>
<% if (t.custom && isBoolTrue(t.custom.without_rowid)) { tblOpts.push('WITHOUT ROWID'); } -%>
<% if (t.custom && isBoolTrue(t.custom.strict)) { tblOpts.push('STRICT'); } -%>
)<% if (tblOpts.length > 0) { %> <%= tblOpts.join(', ') %><% } %>;

<% if (t.indexes) { -%>
<% t.indexes.forEach(idx => { -%>
<% if (!idx.pk && idx.type !== 'primary') { -%>
<%   const idxRawCols = idx.columns || idx.fields || []; -%>
<%   const idxColsList = idxRawCols.map(c => {
       const str = typeof c === 'object' ? (c.value || c.name || c.expression || '') : String(c);
       if (str.startsWith('\`') && str.endsWith('\`')) return str.slice(1, -1);
       if (str.includes('(') || str.includes(' ')) return str;
       return '"' + str + '"';
     }).filter(Boolean); -%>
<%   if (idxColsList.length > 0) { -%>
<%     const idxName = idx.name || ('IDX_' + t.name + '_' + idxColsList.map(c => c.replace(/"/g, '')).join('_')); -%>
CREATE <% if (idx.unique) { %>UNIQUE <% } %>INDEX "<%= idxName %>" ON "<%= t.name %>" (<%- idxColsList.join(', ') %>);
<%   } -%>
<% } -%>
<% }) -%>
<% } -%>
<% }) -%>
`;
