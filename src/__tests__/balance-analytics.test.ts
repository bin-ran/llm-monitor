import { describe, expect, it } from 'vitest'

import { analyzeProviderBreakdown, buildCurrencySummaries } from '../shared/balance-analytics'
import { CURRENCY } from '../shared/provider'

describe('analyzeProviderBreakdown', () => {
  it('智谱只返回总额时不计入已知现金，标为未拆分总额', () => {
    const result = analyzeProviderBreakdown('zhipu', {
      available: 35.5,
      currency: CURRENCY.CNY,
      details: [{ label: '现金余额', value: '35.50' }],
    })

    expect(result.knownCash).toBeNull()
    expect(result.knownGift).toBeNull()
    expect(result.segments).toEqual([
      { kind: 'unsplit', label: '未拆分可用总额', amount: 35.5, percent: 100 },
    ])
  })

  it('千问识别可用额度与现金之间的非现金差额', () => {
    const result = analyzeProviderBreakdown('qwen', {
      available: 100,
      currency: CURRENCY.CNY,
      details: [{ label: '现金余额', value: '40.00' }],
    })

    expect(result.knownCash).toBe(40)
    expect(result.segments.map((s) => [s.kind, s.amount])).toEqual([
      ['cash', 40],
      ['non-cash', 60],
    ])
  })
})

describe('buildCurrencySummaries', () => {
  const sources = [
    {
      id: 'deepseek' as const,
      label: 'DeepSeek',
      balance: {
        available: 100,
        currency: CURRENCY.CNY,
        details: [
          { label: '现金余额', value: '80.00' },
          { label: '赠送余额', value: '20.00' },
        ],
      },
    },
    {
      id: 'zhipu' as const,
      label: '智谱 GLM',
      balance: {
        available: 50,
        currency: CURRENCY.CNY,
        details: [{ label: '现金余额', value: '50.00' }],
      },
    },
    {
      id: 'tokenhub' as const,
      label: '腾讯 TokenHub',
      balance: {
        available: 500,
        currency: CURRENCY.CNY,
        details: [{ label: '现金余额', value: '500.00' }],
      },
    },
    {
      id: 'mimo' as const,
      label: '小米 MiMo',
      balance: {
        available: 10,
        currency: CURRENCY.USD,
        details: [{ label: '现金余额', value: '10.00' }],
      },
    },
  ]

  it('按币种分组统计，且不把智谱未拆分总额计入已知现金', () => {
    const summaries = buildCurrencySummaries(sources, 'all')
    expect(summaries).toHaveLength(2)

    const cny = summaries.find((s) => s.currency === 'CNY')
    expect(cny?.totalAvailable).toBe(650)
    expect(cny?.knownCashTotal).toBe(580)
    expect(cny?.knownGiftTotal).toBe(20)
    expect(cny?.hasUnsplitProviders).toBe(true)
    expect(cny?.unsplitTotal).toBe(50)

    const usd = summaries.find((s) => s.currency === 'USD')
    expect(usd?.totalAvailable).toBe(10)
  })

  it('仅模型额度模式会排除云厂商主账号（千问 / TokenHub）', () => {
    const summaries = buildCurrencySummaries(sources, 'llm')
    const cny = summaries.find((s) => s.currency === 'CNY')
    expect(cny?.totalAvailable).toBe(150)
    expect(cny?.distributions.map((d) => d.providerId)).toEqual(['deepseek', 'zhipu'])
  })
})
