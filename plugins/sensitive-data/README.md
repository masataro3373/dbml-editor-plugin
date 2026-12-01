# 機密データ分類プラグイン (`sensitive-data`)

## 1. プラグイン概要
`sensitive-data` は、`dbml-editor-v2` においてカラム単位で **機密データ区分（PII, PHI, PCI, Confidential, Secret）**、**保護・マスキング方針**、および **取扱メモ（セキュリティ備考）** をメタデータとして分類・管理するためのグローバル拡張プラグインです。

特定の方言に依存せず（`scope: 'global'`）、すべての DBMS 方言で利用でき、HTML データ仕様書出力とも連動します。

| 項目 | 内容 |
| :--- | :--- |
| **プラグイン ID** | `sensitive-data` |
| **パッケージ名** | `sensitive-data-1.0.0.zip` |
| **バージョン** | `1.0.0` |
| **提供機能 (`capabilities`)** | `metadata` |
| **必須ライブラリ (`requires`)** | なし |

---

## 2. このプラグインが提供する機能

### 2.1. カラムレベル機密データ属性 (`columnAttributes`)
カラム編集画面の拡張属性パネルに以下の 3 項目を追加し、DBML の `Metadata Column` ブロックに双方向で保存・復元します。

| 属性キー (`key`) | 型 | デフォルト値 | 説明 |
| :--- | :--- | :--- | :--- |
| `sensitive_types` | `multiselect` (複数選択) | `''` | 機密データ区分（`PII`, `PHI`, `PCI`, `CONFIDENTIAL`, `SECRET` から複数選択可） |
| `masking_policy` | `select` (単一選択) | `''` | 保護・マスキング方針（指定なし / `encrypt`: 暗号化 / `hash`: ハッシュ化 / `masking`: マスキング / `token`: トークン化） |
| `security_note` | `text` | `''` | 取扱メモ・セキュリティ備考（アクセス制御、保持期限、暗号化鍵などの補足事項） |

### 2.2. HTML データ仕様書連動
- 本プラグインで設定した機密データ区分・保護方針・取扱メモは、本体から出力する **HTML データ仕様書** に連動して表示され、セキュリティレビューやデータガバナンス資料として活用できます。

### 2.3. 区分値・選択肢のカスタマイズ方法
プロジェクトや組織のセキュリティ基準に合わせて、`sensitive_types` や `masking_policy` の選択肢を追加・変更できます。
1. `index.js` 内の `columnAttributes` にある対象属性の `options` 配列に `{ value: 'CUSTOM_CODE', labelKey: 'options.customCode' }` を追加（または編集）します。
2. `locales/ja.json` および `locales/en.json` の `options` セクションに、対応するキー（例: `"customCode": "カスタム区分"`）を追記します。
3. プラグインを再ビルド・再配置すると、UI および仕様書出力に新しい区分値が反映されます。

---

## 3. パッケージ構成
```text
sensitive-data/
├── README.md                 # 本ドキュメント（プラグイン説明書）
├── plugin.json               # プラグインマニフェスト
├── index.js                  # エントリポイント（機密データ属性の登録）
└── locales/
    ├── en.json               # 英語翻訳リソース
    └── ja.json               # 日本語翻訳リソース
```

---

## 4. 動作要件・インストール方法
1. **ビルド・インストール**: `node dbml-editor-plugin/scripts/build.mjs sensitive-data`（または `npm --prefix dbml-editor-plugin run build:all`）で生成した ZIP を `dbml-editor-v2/plugins/` に配置します（または `npm --prefix dbml-editor-plugin run deploy:all` を実行）。
2. **アンインストール**: `dbml-editor-v2/plugins/sensitive-data-1.0.0.zip` を削除します。

---

## 更新履歴 (Change Log)

### v1.0.0 (2026-12-01)
- 初回リリース
