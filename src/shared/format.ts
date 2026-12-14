/** 币种展示文案：默认用中文单位，未收录的币种回退为原币种代码 */
const CURRENCY_UNIT_LABELS: Record<string, string> = {
  CNY: '元',
  USD: '美元',
  JPY: '日元',
  HKD: '港元',
  EUR: '欧元',
}

const CURRENCY_SYMBOLS: Record<string, string> = {
  CNY: '￥',
  USD: '$',
  JPY: '¥',
  HKD: 'HK$',
  EUR: '€',
}

export function formatCurrencyUnit(currency: string): string {
  return CURRENCY_UNIT_LABELS[currency] ?? currency
}

export function formatCurrencySymbol(currency: string): string {
  return CURRENCY_SYMBOLS[currency] ?? `${currency} `
}

/** 金额统一保留两位小数 */
export function formatAmount(value: number): string {
  return value.toFixed(2)
}

/** 千分位金额格式化（用于展示层） */
export function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}
