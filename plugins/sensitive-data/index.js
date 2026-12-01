// 日本語コメント: 機密データ分類プラグイン エントリポイント (plugins/sensitive-data/index.js)
// カラム単位で機密データ区分（PII, PHI, PCI, Confidential, Secret）、マスキング方針、
// およびセキュリティ備考をメタデータとして管理するための拡張プラグインです。

export default {
  /**
   * プラグイン有効化コールバック
   * @param {Object} context - プラグイン実行コンテキスト (PluginContext)
   */
  activate(context) {
    // メタデータマネージャーが存在する場合のみカラム属性を登録する
    if (context && context.metadata && typeof context.metadata.registerAttributes === 'function') {
      context.metadata.registerAttributes('sensitive-data', {
        // すべてのDB方言で共通利用できるグローバル属性として登録
        columnAttributes: [
          {
            // 機密データ区分（複数選択可）
            key: 'sensitive_types',
            labelKey: 'attributes.sensitiveTypes',
            hintKey: 'attributes.hintSensitiveTypes',
            type: 'multiselect',
            default: '',
            scope: 'global',
            options: [
              { value: 'PII', labelKey: 'options.pii' },
              { value: 'PHI', labelKey: 'options.phi' },
              { value: 'PCI', labelKey: 'options.pci' },
              { value: 'CONFIDENTIAL', labelKey: 'options.confidential' },
              { value: 'SECRET', labelKey: 'options.secret' },
            ],
          },
          {
            // マスキング・保護方針（単一選択）
            key: 'masking_policy',
            labelKey: 'attributes.maskingPolicy',
            hintKey: 'attributes.hintMaskingPolicy',
            type: 'select',
            default: '',
            scope: 'global',
            options: [
              { value: '', labelKey: 'options.policyNone' },
              { value: 'encrypt', labelKey: 'options.policyEncrypt' },
              { value: 'hash', labelKey: 'options.policyHash' },
              { value: 'masking', labelKey: 'options.policyMasking' },
              { value: 'token', labelKey: 'options.policyToken' },
            ],
          },
          {
            // セキュリティに関する自由記述メモ
            key: 'security_note',
            labelKey: 'attributes.securityNote',
            hintKey: 'attributes.hintSecurityNote',
            type: 'text',
            default: '',
            scope: 'global',
          },
        ],
      });
    }
  },
};
