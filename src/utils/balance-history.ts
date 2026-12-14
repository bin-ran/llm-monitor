import { PROVIDER_STATUS, type ProviderId, type ProviderResult } from '../shared/provider'

export interface BalanceSnapshot {
  at: number
  available: number
  currency: string
}

export interface BalanceTrend {
  delta: number | null
  direction: 'up' | 'down' | 'flat' | 'none'
  snapshots: BalanceSnapshot[]
}

const STORAGE_KEY = 'llm-monitor:snapshots:v1'
const MAX_SNAPSHOTS = 16
/** 数值未变化时，至少隔 5 分钟才记一个新点，避免静态点挤占历史趋势 */
const MIN_UNCHANGED_GAP_MS = 5 * 60 * 1000

type SnapshotStore = Partial<Record<ProviderId, BalanceSnapshot[]>>

function readAll(): SnapshotStore {
  if (typeof localStorage === 'undefined') return {}
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as unknown
    return parsed && typeof parsed === 'object' ? (parsed as SnapshotStore) : {}
  } catch {
    return {}
  }
}

function writeAll(data: SnapshotStore): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // 忽略配额异常
  }
}

export function recordSnapshots(results: ProviderResult[]): SnapshotStore {
  const store = readAll()
  let dirty = false

  for (const result of results) {
    if (result.status !== PROVIDER_STATUS.OK || !result.balance) continue

    const timestamp = result.updatedAt > 0 ? result.updatedAt : Date.now()
    const available = result.balance.available
    const currency = result.balance.currency
    const list = [...(store[result.providerId] ?? [])]
    const last = list[list.length - 1]

    if (last && last.currency === currency) {
      const sameValue = Math.abs(last.available - available) < 0.005
      if (sameValue && timestamp - last.at < MIN_UNCHANGED_GAP_MS) {
        continue
      }
    }

    list.push({ at: timestamp, available, currency })
    if (list.length > MAX_SNAPSHOTS) {
      list.splice(0, list.length - MAX_SNAPSHOTS)
    }
    store[result.providerId] = list
    dirty = true
  }

  if (dirty) writeAll(store)
  return store
}

export function getSnapshots(providerId: ProviderId): BalanceSnapshot[] {
  return readAll()[providerId] ?? []
}

export function clearProviderHistory(providerId: ProviderId): void {
  const store = readAll()
  if (!(providerId in store)) return
  delete store[providerId]
  writeAll(store)
}

export function computeTrend(snapshots: BalanceSnapshot[]): BalanceTrend {
  if (snapshots.length === 0) {
    return { delta: null, direction: 'none', snapshots: [] }
  }
  if (snapshots.length === 1) {
    return { delta: null, direction: 'none', snapshots }
  }

  const latest = snapshots[snapshots.length - 1]
  // 找到最近一条同币种且金额有差异的历史记录作为对比基准；若全一致则 delta = 0
  let previous = snapshots[snapshots.length - 2]
  for (let i = snapshots.length - 2; i >= 0; i -= 1) {
    const candidate = snapshots[i]
    if (candidate.currency !== latest.currency) break
    previous = candidate
    if (Math.abs(latest.available - candidate.available) >= 0.005) break
  }

  if (previous.currency !== latest.currency) {
    return { delta: null, direction: 'none', snapshots }
  }

  const delta = Number((latest.available - previous.available).toFixed(2))
  const direction = Math.abs(delta) < 0.005 ? 'flat' : delta > 0 ? 'up' : 'down'
  return { delta, direction, snapshots }
}

export interface SparklineGeometry {
  line: string
  area: string
  lastX: number
  lastY: number
}

export function buildSparkline(
  snapshots: BalanceSnapshot[],
  width: number,
  height: number,
  padding = 4,
): SparklineGeometry | null {
  if (snapshots.length < 2) return null

  const latestCurrency = snapshots[snapshots.length - 1].currency
  const sameCurrency = snapshots.filter((item) => item.currency === latestCurrency)
  if (sameCurrency.length < 2) return null

  const values = sameCurrency.map((item) => item.available)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min
  const innerW = Math.max(1, width - padding * 2)
  const innerH = Math.max(1, height - padding * 2)

  const points = sameCurrency.map((item, idx) => {
    const x = padding + (idx / (sameCurrency.length - 1)) * innerW
    const y =
      span < 0.001
        ? padding + innerH / 2
        : padding + innerH - ((item.available - min) / span) * innerH
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) }
  })

  const line = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ')
  const first = points[0]
  const last = points[points.length - 1]
  const bottom = height - padding
  const area = `${line} L${last.x},${bottom} L${first.x},${bottom} Z`

  return { line, area, lastX: last.x, lastY: last.y }
}
