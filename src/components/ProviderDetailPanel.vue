<template>
  <div class="space-y-4">
    <!-- 平台头部 -->
    <section class="surface-card p-5">
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div class="flex min-w-0 items-start gap-3">
          <div
            class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line bg-sec"
          >
            <ProviderIcon :provider-id="providerId" class="!h-6 !w-6" />
          </div>
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <h1 class="text-[18px] font-semibold tracking-tight text-ink">{{ meta.label }}</h1>
              <span
                class="rounded-md border px-2 py-0.5 text-[10px] font-medium"
                :class="
                  meta.balanceScope === 'cloud-account'
                    ? 'border-warning/30 bg-warning-soft text-warning'
                    : 'border-primary/30 bg-primary-soft text-primary'
                "
              >
                {{ meta.balanceScope === 'cloud-account' ? '云厂商全账户余额' : '大模型专用额度' }}
              </span>
              <span
                class="rounded-full border px-2 py-0.5 text-[10px] font-medium"
                :class="statusBadgeClass"
              >
                {{ statusLabel }}
              </span>
            </div>
            <p class="mt-1 text-[12px] text-sub">{{ meta.accountingNote }}</p>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            class="btn-secondary"
            :disabled="isRefreshing"
            @click="emit('refresh-one', providerId)"
          >
            <span class="i-carbon-renew text-[13px]" :class="{ 'animate-spin': isRefreshing }" />
            <span>{{ isRefreshing ? '刷新中…' : '刷新' }}</span>
          </button>
          <button type="button" class="btn-secondary" @click="store.openConsole(providerId)">
            <span>控制台</span>
            <span class="i-carbon-arrow-up-right text-[13px]" />
          </button>
          <button type="button" class="btn" @click="emit('open-config', providerId)">
            <span class="i-carbon-settings text-[13px]" />
            <span>{{ card?.hasCredential ? '配置与阈值' : '接入凭据' }}</span>
          </button>
        </div>
      </div>
    </section>

    <!-- 未配置 / 异常提示 -->
    <section
      v-if="!card?.hasCredential"
      class="surface-card flex flex-col items-center px-6 py-10 text-center"
    >
      <p class="text-[14px] font-medium text-ink">尚未配置 {{ meta.label }} 凭据</p>
      <p class="mt-1 max-w-md text-[12px] text-sub">{{ meta.credentialHint }}</p>
      <button type="button" class="btn mt-4" @click="emit('open-config', providerId)">
        <span class="i-carbon-add text-[14px]" />
        <span>立即配置</span>
      </button>
    </section>

    <template v-else>
      <!-- 主余额与脉冲走势图 -->
      <section class="grid grid-cols-1 gap-4 lg:grid-cols-[1.1fr_1fr]">
        <div class="surface-card flex flex-col justify-between p-5">
          <div>
            <div class="flex items-center justify-between text-[11px] text-sub">
              <span>当前可用余额 ({{ currency }})</span>
              <span class="font-mono text-mute tabular-nums">更新于 {{ updatedAtText }}</span>
            </div>

            <div class="mt-2 flex flex-wrap items-baseline gap-2.5">
              <div class="flex items-baseline gap-1">
                <span class="text-[20px] font-medium text-primary">
                  {{ formatCurrencySymbol(currency) }}
                </span>
                <span class="text-[36px] font-semibold leading-none tracking-tight text-ink tabular-nums">
                  {{ balance ? formatMoney(balance.available) : '—' }}
                </span>
              </div>

              <span
                v-if="trend.delta !== null"
                class="rounded-md px-2 py-0.5 text-[11px] font-medium tabular-nums"
                :class="trendBadgeClass"
              >
                {{ trendText }}
              </span>
            </div>

            <p v-if="card.result.errorMessage" class="mt-3 text-[12px] text-error">
              {{ card.result.errorMessage }}
            </p>
          </div>

          <div class="mt-5 border-t border-line pt-3">
            <div v-if="threshold !== undefined" class="flex items-center justify-between text-[11px]">
              <span class="text-sub">低余额告警阈值</span>
              <span
                class="font-mono tabular-nums"
                :class="isLowBalance ? 'text-accent font-medium' : 'text-ink'"
              >
                {{ formatCurrencySymbol(currency) }}{{ formatMoney(threshold) }}
                <template v-if="isLowBalance">（已低于阈值）</template>
              </span>
            </div>
            <div v-else class="flex items-center justify-between text-[11px] text-mute">
              <span>未设置告警阈值</span>
              <button
                type="button"
                class="cursor-pointer text-primary transition hover:underline"
                @click="emit('open-config', providerId)"
              >
                去设置
              </button>
            </div>
          </div>
        </div>

        <!-- 本地历史脉冲折线图 -->
        <div class="surface-card flex flex-col justify-between p-5">
          <div class="flex items-center justify-between">
            <span class="text-[12px] font-medium text-ink">本地余额波动</span>
            <span class="font-mono text-[10px] text-mute tabular-nums">
              {{ trend.snapshots.length }} 次采样
            </span>
          </div>

          <div v-if="sparkline" class="my-3">
            <svg viewBox="0 0 280 76" class="h-[76px] w-full overflow-visible">
              <defs>
                <linearGradient :id="`spark-grad-${providerId}`" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="var(--color-primary)" stop-opacity="0.28" />
                  <stop offset="100%" stop-color="var(--color-primary)" stop-opacity="0" />
                </linearGradient>
              </defs>
              <path :d="sparkline.area" :fill="`url(#spark-grad-${providerId})`" />
              <path
                :d="sparkline.line"
                fill="none"
                stroke="var(--color-primary)"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <circle
                :cx="sparkline.lastX"
                :cy="sparkline.lastY"
                r="3.5"
                fill="var(--color-accent)"
                stroke="var(--color-surface)"
                stroke-width="1.5"
              />
            </svg>
          </div>
          <div v-else class="my-5 text-center text-[11px] text-mute">
            再刷新几次后将自动绘制本地余额变化曲线
          </div>

          <div class="flex items-center justify-between text-[10px] text-mute">
            <span>仅记录在本机，不上传云端</span>
            <button
              v-if="trend.snapshots.length > 0"
              type="button"
              class="cursor-pointer text-sub transition hover:text-ink"
              @click="onClearHistory"
            >
              清空记录
            </button>
          </div>
        </div>
      </section>

      <!-- 余额构成拆解 -->
      <section v-if="breakdown" class="surface-card p-5">
        <div class="flex items-center justify-between">
          <h2 class="text-[13px] font-semibold text-ink">额度构成拆解</h2>
          <span class="text-[11px] text-sub">{{ breakdownBadgeText }}</span>
        </div>

        <div v-if="breakdown.segments.length > 0" class="mt-3 space-y-3">
          <div class="flex h-2.5 w-full overflow-hidden rounded-full bg-sec">
            <div
              v-for="seg in breakdown.segments"
              :key="seg.kind"
              class="h-full transition-all"
              :class="segmentColorClass(seg.kind)"
              :style="{ width: `${Math.max(seg.percent, 2)}%` }"
            />
          </div>

          <div class="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div
              v-for="seg in breakdown.segments"
              :key="seg.kind"
              class="flex items-center justify-between rounded-lg border border-line bg-sec px-3 py-2"
            >
              <span class="inline-flex items-center gap-2 text-[12px] text-sub">
                <span class="h-2 w-2 rounded-full" :class="segmentColorClass(seg.kind)" />
                <span>{{ seg.label }}</span>
              </span>
              <div class="text-right">
                <span class="text-[13px] font-semibold text-ink tabular-nums">
                  {{ formatCurrencySymbol(currency) }}{{ formatMoney(seg.amount) }}
                </span>
                <span class="ml-1.5 text-[10px] text-mute tabular-nums">
                  {{ seg.percent.toFixed(0) }}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 近期本地快照 -->
      <section v-if="recentRows.length > 0" class="surface-card overflow-hidden">
        <div class="flex items-center justify-between border-b border-line bg-sec px-4 py-2.5">
          <h2 class="text-[12px] font-semibold text-ink">近期刷新记录</h2>
          <span class="text-[10px] text-sub">最近 {{ recentRows.length }} 条</span>
        </div>
        <div class="divide-y divide-line">
          <div
            v-for="snap in recentRows"
            :key="snap.at"
            class="flex items-center justify-between px-4 py-2.5 text-[12px]"
          >
            <span class="font-mono text-[11px] text-sub tabular-nums">{{ snap.timeLabel }}</span>
            <div class="flex items-center gap-3">
              <span
                v-if="snap.deltaLabel"
                class="font-mono text-[11px] tabular-nums"
                :class="snap.deltaClass"
              >
                {{ snap.deltaLabel }}
              </span>
              <span class="font-mono text-ink tabular-nums">
                {{ formatCurrencySymbol(snap.currency) }}{{ formatMoney(snap.available) }}
              </span>
            </div>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import ProviderIcon from './ProviderIcon.vue'
import { analyzeProviderBreakdown, type SegmentKind } from '../shared/balance-analytics'
import { formatCurrencySymbol, formatMoney } from '../shared/format'
import {
  BREAKDOWN_MODE,
  PROVIDER_META,
  PROVIDER_STATUS,
  type ProviderId,
} from '../shared/provider'
import { useProvidersStore } from '../stores/providers'
import {
  buildSparkline,
  clearProviderHistory,
  computeTrend,
  getSnapshots,
} from '../utils/balance-history'
import { formatTime } from '../utils/format'

interface Props {
  providerId: ProviderId
  refreshingIds: Record<string, boolean>
}

const props = defineProps<Props>()

const emit = defineEmits<{
  'open-config': [providerId: ProviderId]
  'refresh-one': [providerId: ProviderId]
}>()

const store = useProvidersStore()

const meta = computed(() => PROVIDER_META[props.providerId])
const card = computed(() => store.cards.find((item) => item.id === props.providerId))
const balance = computed(() => card.value?.result.balance ?? null)
const currency = computed(() => balance.value?.currency ?? meta.value.currency)
const threshold = computed(() => store.settings.thresholds[props.providerId])
const isRefreshing = computed(
  () => store.isRefreshing || Boolean(props.refreshingIds[props.providerId]),
)

const isLowBalance = computed(
  () =>
    threshold.value !== undefined &&
    balance.value !== null &&
    balance.value.available < threshold.value,
)

const statusLabel = computed(() => {
  switch (card.value?.result.status) {
    case PROVIDER_STATUS.OK:
      return isLowBalance.value ? '低于阈值' : '监控正常'
    case PROVIDER_STATUS.ERROR:
      return '请求异常'
    case PROVIDER_STATUS.INVALID_CREDENTIAL:
      return '凭证失效'
    case PROVIDER_STATUS.LOADING:
      return '刷新中'
    default:
      return card.value?.hasCredential ? '待查询' : '未配置'
  }
})

const statusBadgeClass = computed(() => {
  switch (card.value?.result.status) {
    case PROVIDER_STATUS.OK:
      return isLowBalance.value
        ? 'border-warning/30 bg-warning-soft text-warning'
        : 'border-success/30 bg-success-soft text-success'
    case PROVIDER_STATUS.ERROR:
    case PROVIDER_STATUS.INVALID_CREDENTIAL:
      return 'border-error/30 bg-error-soft text-error'
    default:
      return 'border-line bg-sec text-sub'
  }
})

const updatedAtText = computed(() => formatTime(card.value?.result.updatedAt ?? 0))

const breakdown = computed(() =>
  balance.value ? analyzeProviderBreakdown(props.providerId, balance.value) : null,
)

const breakdownBadgeText = computed(() => {
  switch (meta.value.breakdownMode) {
    case BREAKDOWN_MODE.TOTAL_ONLY:
      return '仅总额（无拆项）'
    case BREAKDOWN_MODE.AVAILABLE_AND_CASH:
      return '可用额度 + 现金'
    default:
      return '现金 + 赠送/代金券'
  }
})

const trend = computed(() => {
  void store.historyTick
  return computeTrend(getSnapshots(props.providerId))
})

const sparkline = computed(() => buildSparkline(trend.value.snapshots, 280, 76))

const trendText = computed(() => {
  if (trend.value.delta === null) return ''
  if (trend.value.direction === 'up') return `较上次 +${formatMoney(trend.value.delta)}`
  if (trend.value.direction === 'down') {
    return `较上次 -${formatMoney(Math.abs(trend.value.delta))}`
  }
  return '较上次持平'
})

const trendBadgeClass = computed(() => {
  if (trend.value.direction === 'up') return 'bg-success-soft text-success'
  if (trend.value.direction === 'down') return 'bg-warning-soft text-warning'
  return 'bg-sec text-sub'
})

const recentRows = computed(() => {
  const list = trend.value.snapshots
  const rows: Array<{
    at: number
    timeLabel: string
    available: number
    currency: string
    deltaLabel: string
    deltaClass: string
  }> = []

  for (let i = list.length - 1; i >= Math.max(0, list.length - 6); i -= 1) {
    const cur = list[i]
    const prev = i > 0 ? list[i - 1] : null
    let deltaLabel = ''
    let deltaClass = 'text-mute'
    if (prev && prev.currency === cur.currency) {
      const diff = Number((cur.available - prev.available).toFixed(2))
      if (diff > 0) {
        deltaLabel = `+${formatMoney(diff)}`
        deltaClass = 'text-success'
      } else if (diff < 0) {
        deltaLabel = `-${formatMoney(Math.abs(diff))}`
        deltaClass = 'text-warning'
      }
    }

    const d = new Date(cur.at)
    const timeLabel = `${(d.getMonth() + 1).toString().padStart(2, '0')}-${d
      .getDate()
      .toString()
      .padStart(2, '0')} ${d.getHours().toString().padStart(2, '0')}:${d
      .getMinutes()
      .toString()
      .padStart(2, '0')}:${d.getSeconds().toString().padStart(2, '0')}`

    rows.push({
      at: cur.at,
      timeLabel,
      available: cur.available,
      currency: cur.currency,
      deltaLabel,
      deltaClass,
    })
  }

  return rows
})

function segmentColorClass(kind: SegmentKind): string {
  switch (kind) {
    case 'cash':
      return 'bg-primary'
    case 'gift':
      return 'bg-cyan'
    case 'non-cash':
      return 'bg-accent'
    default:
      return 'bg-mute'
  }
}

function onClearHistory(): void {
  clearProviderHistory(props.providerId)
  store.historyTick += 1
}
</script>
