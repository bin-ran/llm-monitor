export const PROVIDER_IDS = [
  'deepseek',
  'kimi',
  'zhipu',
  'minimax',
  'mimo',
  'qwen',
  'tokenhub',
] as const

export type ProviderId = (typeof PROVIDER_IDS)[number]

export const PROVIDER_STATUS = {
  IDLE: 'idle',
  LOADING: 'loading',
  OK: 'ok',
  ERROR: 'error',
  MISSING_CREDENTIAL: 'missing-credential',
  INVALID_CREDENTIAL: 'invalid-credential',
} as const

export type ProviderStatus = (typeof PROVIDER_STATUS)[keyof typeof PROVIDER_STATUS]

export const CURRENCY = {
  CNY: 'CNY',
  USD: 'USD',
} as const

export const CREDENTIAL_KIND = {
  API_KEY: 'api-key',
  COOKIE: 'cookie',
  ACCESS_KEY: 'access-key',
} as const

export type CredentialKind = (typeof CREDENTIAL_KIND)[keyof typeof CREDENTIAL_KIND]

export const REFRESH_INTERVAL_OPTIONS = [60, 300, 1800, 3600] as const

/** 凭据字段集合，key 与各适配器读取的字段名一致 */
export type ProviderCredential = Record<string, string>

export interface CredentialField {
  key: string
  label: string
  placeholder: string
  isSecret: boolean
  isMultiline: boolean
}

export interface ProviderBalanceDetail {
  label: string
  value: string
}

export interface ProviderBalance {
  /** 可用余额 */
  available: number
  /** 币种，如 CNY */
  currency: string
  /** 卡片明细，固定为「现金余额 / 赠送余额」两行 */
  details: ProviderBalanceDetail[]
}

export interface ProviderResult {
  providerId: ProviderId
  status: ProviderStatus
  balance: ProviderBalance | null
  errorMessage: string
  /** 毫秒时间戳，0 表示尚未查询 */
  updatedAt: number
}

export interface ProviderCredentialState {
  providerId: ProviderId
  hasCredential: boolean
  /** 脱敏后的预览，如 sk-12***abcd */
  credentialPreview: string
}

/** 登录窗口结果（目前用于小米 MiMo 抓取登录态） */
export interface LoginResult {
  ok: boolean
  message: string
}

export interface AppSettings {
  autoRefreshEnabled: boolean
  refreshIntervalSeconds: number
  /** 各平台余额告警阈值，单位与该平台币种一致 */
  thresholds: Partial<Record<ProviderId, number>>
}

export interface AppConfigView {
  providers: ProviderCredentialState[]
  settings: AppSettings
  configPath: string
  isEncryptionAvailable: boolean
}

export const BALANCE_SCOPE = {
  LLM: 'llm',
  CLOUD_ACCOUNT: 'cloud-account',
} as const

export type BalanceScope = (typeof BALANCE_SCOPE)[keyof typeof BALANCE_SCOPE]

export const BREAKDOWN_MODE = {
  CASH_AND_GIFT: 'cash-and-gift',
  TOTAL_ONLY: 'total-only',
  AVAILABLE_AND_CASH: 'available-and-cash',
} as const

export type BreakdownMode = (typeof BREAKDOWN_MODE)[keyof typeof BREAKDOWN_MODE]

export interface ProviderMeta {
  id: ProviderId
  label: string
  /** 控制台地址，用于跳转充值与查看账单 */
  homepage: string
  /** 默认币种（部分平台支持接口动态返回币种） */
  currency: string
  /** 余额作用域：专用模型额度 vs 云厂商主账号通用余额 */
  balanceScope: BalanceScope
  /** 余额构成拆解方式 */
  breakdownMode: BreakdownMode
  /** 金额统计口径说明 */
  accountingNote: string
  credentialKind: CredentialKind
  credentialFields: CredentialField[]
  /** 需要网页登录的平台，登录窗口地址 */
  loginUrl: string
  /** 凭据填写提示 */
  credentialHint: string
}

const API_KEY_FIELD: CredentialField = {
  key: 'apiKey',
  label: 'API Key',
  placeholder: 'sk-...',
  isSecret: true,
  isMultiline: false,
}

export const PROVIDER_META: Record<ProviderId, ProviderMeta> = {
  deepseek: {
    id: 'deepseek',
    label: 'DeepSeek',
    homepage: 'https://platform.deepseek.com',
    currency: CURRENCY.CNY,
    balanceScope: BALANCE_SCOPE.LLM,
    breakdownMode: BREAKDOWN_MODE.CASH_AND_GIFT,
    accountingNote: '返回总可用余额，并拆分为充值余额与赠送余额',
    credentialKind: CREDENTIAL_KIND.API_KEY,
    credentialFields: [API_KEY_FIELD],
    loginUrl: '',
    credentialHint: '开放平台「API Keys」中创建',
  },
  kimi: {
    id: 'kimi',
    label: 'Kimi',
    homepage: 'https://platform.kimi.com',
    currency: CURRENCY.CNY,
    balanceScope: BALANCE_SCOPE.LLM,
    breakdownMode: BREAKDOWN_MODE.CASH_AND_GIFT,
    accountingNote: '返回可用余额，并拆分为现金与代金券',
    credentialKind: CREDENTIAL_KIND.API_KEY,
    credentialFields: [API_KEY_FIELD],
    loginUrl: '',
    credentialHint: '开放平台「API 密钥」中创建',
  },
  zhipu: {
    id: 'zhipu',
    label: '智谱 GLM',
    homepage: 'https://open.bigmodel.cn',
    currency: CURRENCY.CNY,
    balanceScope: BALANCE_SCOPE.LLM,
    breakdownMode: BREAKDOWN_MODE.TOTAL_ONLY,
    accountingNote: '接口仅返回当前可用总额，不拆分现金与赠送余额',
    credentialKind: CREDENTIAL_KIND.API_KEY,
    credentialFields: [API_KEY_FIELD],
    loginUrl: '',
    credentialHint: '开放平台「API Key 管理」中创建',
  },
  minimax: {
    id: 'minimax',
    label: 'MiniMax',
    homepage: 'https://platform.minimaxi.com',
    currency: CURRENCY.CNY,
    balanceScope: BALANCE_SCOPE.LLM,
    breakdownMode: BREAKDOWN_MODE.CASH_AND_GIFT,
    accountingNote: '返回可用总额，并拆分为现金与代金券',
    credentialKind: CREDENTIAL_KIND.API_KEY,
    credentialFields: [API_KEY_FIELD],
    loginUrl: '',
    credentialHint: '开放平台「接口密钥」中创建',
  },
  mimo: {
    id: 'mimo',
    label: '小米 MiMo',
    homepage: 'https://platform.xiaomimimo.com',
    currency: CURRENCY.CNY,
    balanceScope: BALANCE_SCOPE.LLM,
    breakdownMode: BREAKDOWN_MODE.CASH_AND_GIFT,
    accountingNote: '返回总余额与币种（随账号动态返回），并拆分为现金与赠送',
    credentialKind: CREDENTIAL_KIND.COOKIE,
    credentialFields: [
      {
        key: 'cookie',
        label: 'Cookie',
        placeholder: 'api-platform_serviceToken=...; userId=...',
        isSecret: true,
        isMultiline: true,
      },
    ],
    loginUrl: 'https://platform.xiaomimimo.com/#/console/balance',
    credentialHint: '官方未开放余额接口，需登录态 Cookie；点「登录获取」自动抓取',
  },
  qwen: {
    id: 'qwen',
    label: '千问AI平台',
    homepage: 'https://platform.qianwenai.com/home',
    currency: CURRENCY.CNY,
    balanceScope: BALANCE_SCOPE.CLOUD_ACCOUNT,
    breakdownMode: BREAKDOWN_MODE.AVAILABLE_AND_CASH,
    accountingNote: '查询阿里云整个账号可用额度与现金可用（含其他云服务共用，无赠送拆分）',
    credentialKind: CREDENTIAL_KIND.ACCESS_KEY,
    credentialFields: [
      {
        key: 'accessKeyId',
        label: 'AccessKey ID',
        placeholder: 'LTAI5t...',
        isSecret: false,
        isMultiline: false,
      },
      {
        key: 'accessKeySecret',
        label: 'AccessKey Secret',
        placeholder: '阿里云 RAM 密钥',
        isSecret: true,
        isMultiline: false,
      },
    ],
    loginUrl: '',
    credentialHint:
      '模型 API Key 无法查询余额，需阿里云 RAM 密钥（bssapi:QueryAccountBalance 只读权限）',
  },
  tokenhub: {
    id: 'tokenhub',
    label: '腾讯 TokenHub',
    homepage: 'https://console.cloud.tencent.com/tokenhub',
    currency: CURRENCY.CNY,
    balanceScope: BALANCE_SCOPE.CLOUD_ACCOUNT,
    breakdownMode: BREAKDOWN_MODE.CASH_AND_GIFT,
    accountingNote: '查询腾讯云整个账号 RealBalance（分转元），并拆分为现金账户与赠送账户',
    credentialKind: CREDENTIAL_KIND.ACCESS_KEY,
    credentialFields: [
      {
        key: 'secretId',
        label: 'SecretId',
        placeholder: 'AKID...',
        isSecret: false,
        isMultiline: false,
      },
      {
        key: 'secretKey',
        label: 'SecretKey',
        placeholder: '腾讯云 CAM 密钥',
        isSecret: true,
        isMultiline: false,
      },
    ],
    loginUrl: '',
    credentialHint:
      '按量付费需腾讯云 CAM 密钥（子账号授予 finance:DescribeAccountBalance，resource *）；查到的是整个腾讯云账户余额',
  },
}

export const DEFAULT_SETTINGS: AppSettings = {
  autoRefreshEnabled: true,
  refreshIntervalSeconds: 300,
  thresholds: {},
}
