import { BALANCE_DETAIL_LABEL } from './balance-detail'
import {
  BALANCE_SCOPE,
  BREAKDOWN_MODE,
  PROVIDER_META,
  type BalanceScope,
  type BreakdownMode,
  type ProviderBalance,
  type ProviderId,
} from './provider'

export type ScopeFilter = 'all' | 'llm'

export type SegmentKind = 'cash' | 'gift' | 'unsplit' | 'non-cash'

export interface BalanceSegment {
  kind: SegmentKind
  label: string
  amount: number
  percent: number
}

export interface AnalyzedBreakdown {
  mode: BreakdownMode
  scope: BalanceScope
  currency: string
  available: number
  /** 仅真实可拆或独立标明现金的平台计入此值，智谱未拆分额度为 null */
  knownCash: number | null
  /** 仅明确有赠送/代金券概念的平台计入 */
  knownGift: number | null
  segments: BalanceSegment[]
  note: string
}

export interface CurrencyDistributionItem {
  providerId: ProviderId
  label: string
  scope: BalanceScope
  available: number
  sharePercent: number
  colorToken: string
}

export interface CurrencySummary {
  currency: string
  totalAvailable: number
  /** 已明确拆出现金的平台之和（不包含智谱等未拆分总额平台） */
  knownCashTotal: number
  knownGiftTotal: number
  /** 是否存在未拆分的平台（例如智谱 GLM） */
  hasUnsplitProviders: boolean
  /** 未拆分的平台总额 */
  unsplitTotal: number
  providerCount: number
  distributions: CurrencyDistributionItem[]
}

export interface AnalyticsSource {
  id: ProviderId
  label: string
  balance: ProviderBalance | null
}

const PROVIDER_PALETTE: string[] = [
  '#14B8A6',
  '#22D3EE',
  '#F2A679',
  '#38BDF8',
  '#34D399',
  '#A78BFA',
  '#FBBF24',
]

function readDetailAmount(balance: ProviderBalance, label: string): number {
  const detail = balance.details.find((item) => item.label === label)
  if (!detail) return 0
  const parsed = Number.parseFloat(detail.value)
  return Number.isFinite(parsed) ? parsed : 0
}

function toSegments(
  available: number,
  raw: Array<{ kind: SegmentKind; label: string; amount: number }>,
): BalanceSegment[] {
  const positive = raw.filter((item) => item.amount > 0.004)
  const base = available > 0 ? available : positive.reduce((s, item) => s + item.amount, 0)
  if (base <= 0 || positive.length === 0) return []

  return positive.map((item) => ({
    ...item,
    percent: Math.min(100, Math.max(0, (item.amount / base) * 100)),
  }))
}

/**
 * 按平台统计口径诚实拆解单家余额构成：
 * - 智谱仅返回可用总额，不将其标为纯现金；
 * - 千问返回阿里云可用额度与现金可用，差额标为非现金/授信差额；
 * - 其余平台按现金 + 赠送/代金券拆解（若有非现金/授信差额亦单独标出）。
 */
export function analyzeProviderBreakdown(
  providerId: ProviderId,
  balance: ProviderBalance,
): AnalyzedBreakdown {
  const meta = PROVIDER_META[providerId]
  const available = balance.available

  if (meta.breakdownMode === BREAKDOWN_MODE.TOTAL_ONLY) {
    return {
      mode: meta.breakdownMode,
      scope: meta.balanceScope,
      currency: balance.currency,
      available,
      knownCash: null,
      knownGift: null,
      segments: toSegments(available, [
        { kind: 'unsplit', label: '未拆分可用总额', amount: available },
      ]),
      note: meta.accountingNote,
    }
  }

  const cash = readDetailAmount(balance, BALANCE_DETAIL_LABEL.CASH)
  const gift = readDetailAmount(balance, BALANCE_DETAIL_LABEL.GIFT)

  if (meta.breakdownMode === BREAKDOWN_MODE.AVAILABLE_AND_CASH) {
    const nonCash = Math.max(0, Number((available - cash).toFixed(2)))
    return {
      mode: meta.breakdownMode,
      scope: meta.balanceScope,
      currency: balance.currency,
      available,
      knownCash: cash,
      knownGift: null,
      segments: toSegments(available, [
        { kind: 'cash', label: '现金可用', amount: cash },
        { kind: 'non-cash', label: '非现金/授信额度', amount: nonCash },
      ]),
      note: meta.accountingNote,
    }
  }

  const diff = Math.max(0, Number((available - (cash + gift)).toFixed(2)))
  const rawSegments: Array<{ kind: SegmentKind; label: string; amount: number }> = [
    { kind: 'cash', label: '现金', amount: cash },
    { kind: 'gift', label: '赠送/券', amount: gift },
  ]
  if (diff >= 0.02) {
    rawSegments.push({ kind: 'non-cash', label: '其他额度', amount: diff })
  }

  return {
    mode: meta.breakdownMode,
    scope: meta.balanceScope,
    currency: balance.currency,
    available,
    knownCash: cash,
    knownGift: gift,
    segments: toSegments(available, rawSegments),
    note: meta.accountingNote,
  }
}

/** 按范围与币种聚合多平台余额，避免跨币种或云账户与专用额度混加造成失真 */
export function buildCurrencySummaries(
  sources: AnalyticsSource[],
  scopeFilter: ScopeFilter,
): CurrencySummary[] {
  const grouped = new Map<
    string,
    {
      totalAvailable: number
      knownCashTotal: number
      knownGiftTotal: number
      hasUnsplitProviders: boolean
      unsplitTotal: number
      items: Array<{ providerId: ProviderId; label: string; scope: BalanceScope; available: number }>
    }
  >()

  for (const source of sources) {
    if (!source.balance) continue
    const meta = PROVIDER_META[source.id]
    if (scopeFilter === 'llm' && meta.balanceScope !== BALANCE_SCOPE.LLM) continue

    const breakdown = analyzeProviderBreakdown(source.id, source.balance)
    const entry = grouped.get(breakdown.currency) ?? {
      totalAvailable: 0,
      knownCashTotal: 0,
      knownGiftTotal: 0,
      hasUnsplitProviders: false,
      unsplitTotal: 0,
      items: [],
    }

    entry.totalAvailable += breakdown.available
    if (breakdown.knownCash !== null) {
      entry.knownCashTotal += breakdown.knownCash
    } else {
      entry.hasUnsplitProviders = true
      entry.unsplitTotal += breakdown.available
    }
    if (breakdown.knownGift !== null) {
      entry.knownGiftTotal += breakdown.knownGift
    }

    entry.items.push({
      providerId: source.id,
      label: source.label,
      scope: meta.balanceScope,
      available: breakdown.available,
    })

    grouped.set(breakdown.currency, entry)
  }

  return Array.from(grouped.entries()).map(([currency, data]) => {
    const positiveTotal = data.items.reduce((sum, item) => sum + Math.max(0, item.available), 0)
    const sorted = [...data.items].sort((a, b) => b.available - a.available)
    const distributions: CurrencyDistributionItem[] = sorted.map((item, index) => ({
      ...item,
      sharePercent:
        positiveTotal > 0 ? Math.max(0, (Math.max(0, item.available) / positiveTotal) * 100) : 0,
      colorToken: PROVIDER_PALETTE[index % PROVIDER_PALETTE.length],
    }))

    return {
      currency,
      totalAvailable: data.totalAvailable,
      knownCashTotal: data.knownCashTotal,
      knownGiftTotal: data.knownGiftTotal,
      hasUnsplitProviders: data.hasUnsplitProviders,
      unsplitTotal: data.unsplitTotal,
      providerCount: data.items.length,
      distributions,
    }
  })
}
