<template>
  <div class="space-y-5">
    <!-- 多币种汇总与占比条 -->
    <section
      v-if="summaries.length > 0"
      class="grid gap-3"
      :class="summaries.length > 1 ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'"
    >
      <div v-for="summary in summaries" :key="summary.currency" class="surface-card p-5">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div class="flex items-center gap-2">
              <span class="text-[12px] font-medium text-sub">
                {{ scopeFilter === 'llm' ? '模型专用可用余额' : '汇总可用余额' }}
              </span>
              <span
                class="rounded-md border border-line bg-sec px-1.5 py-0.5 font-mono text-[10px] text-sub"
              >
                {{ summary.currency }} · {{ summary.providerCount }} 家
              </span>
            </div>

            <div class="mt-2 flex items-baseline gap-1.5">
              <span class="text-[20px] font-medium text-primary">
                {{ formatCurrencySymbol(summary.currency) }}
              </span>
              <span class="text-[36px] font-semibold leading-none tracking-tight text-ink tabular-nums">
                {{ formatMoney(summary.totalAvailable) }}
              </span>
            </div>

            <!-- 诚实拆解汇总：不将未拆分总额混入纯现金 -->
            <div class="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
              <span
                v-if="summary.knownCashTotal > 0"
                class="inline-flex items-center gap-1.5 rounded-md bg-sec px-2 py-1 text-sub"
              >
                <span class="h-1.5 w-1.5 rounded-full bg-primary" />
                <span>可拆现金</span>
                <span class="font-mono text-ink tabular-nums">
                  {{ formatCurrencySymbol(summary.currency) }}{{ formatMoney(summary.knownCashTotal) }}
                </span>
              </span>

              <span
                v-if="summary.knownGiftTotal > 0"
                class="inline-flex items-center gap-1.5 rounded-md bg-sec px-2 py-1 text-sub"
              >
                <span class="h-1.5 w-1.5 rounded-full bg-cyan" />
                <span>赠送/券</span>
                <span class="font-mono text-ink tabular-nums">
                  {{ formatCurrencySymbol(summary.currency) }}{{ formatMoney(summary.knownGiftTotal) }}
                </span>
              </span>

              <span
                v-if="summary.hasUnsplitProviders"
                class="inline-flex items-center gap-1.5 rounded-md bg-sec px-2 py-1 text-sub"
                title="部分平台接口不区分现金与赠送，仅返回可用总额"
              >
                <span class="h-1.5 w-1.5 rounded-full bg-mute" />
                <span>未拆总额</span>
                <span class="font-mono text-ink tabular-nums">
                  {{ formatCurrencySymbol(summary.currency) }}{{ formatMoney(summary.unsplitTotal) }}
                </span>
              </span>
            </div>
          </div>

          <!-- 占比图例 -->
          <div class="min-w-[200px] flex-1 space-y-2 lg:max-w-[340px]">
            <div class="flex items-center justify-between text-[11px] text-sub">
              <span>余额分布占比</span>
              <span v-if="scopeFilter === 'all' && hasCloudAccountInScope" class="text-[10px] text-accent">
                含云厂商主账户余额
              </span>
            </div>

            <div class="flex h-2.5 w-full overflow-hidden rounded-full bg-sec p-0.5">
              <button
                v-for="dist in summary.distributions"
                :key="dist.providerId"
                type="button"
                class="h-full cursor-pointer first:rounded-l-full last:rounded-r-full transition-opacity hover:opacity-80"
                :style="{
                  width: `${Math.max(dist.sharePercent, 2)}%`,
                  backgroundColor: dist.colorToken,
                }"
                :title="`${dist.label}: ${formatCurrencySymbol(summary.currency)}${formatMoney(dist.available)} (${dist.sharePercent.toFixed(1)}%)`"
                @click="emit('select-provider', dist.providerId)"
              />
            </div>

            <div class="flex flex-wrap gap-x-3 gap-y-1">
              <button
                v-for="dist in summary.distributions"
                :key="dist.providerId"
                type="button"
                class="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-sub transition hover:text-ink"
                @click="emit('select-provider', dist.providerId)"
              >
                <span
                  class="h-2 w-2 rounded-full"
                  :style="{ backgroundColor: dist.colorToken }"
                />
                <span>{{ dist.label }}</span>
                <span class="font-mono text-[10px] text-mute tabular-nums">
                  {{ dist.sharePercent.toFixed(0) }}%
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 首次接入空状态 -->
    <section v-if="configuredCount === 0" class="surface-card px-6 py-12 text-center">
      <div
        class="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-sec text-primary"
      >
        <span class="i-carbon-plug text-[20px]" />
      </div>
      <h2 class="mt-3 text-[16px] font-semibold text-ink">开始接入你的第一个大模型平台</h2>
      <p class="mx-auto mt-1.5 max-w-md text-[12px] text-sub">
        所有凭据仅加密存储在本地。点击左侧平台或下方快捷按钮，在滑出抽屉中即可完成配置。
      </p>
      <div class="mt-5 flex flex-wrap justify-center gap-2">
        <button
          v-for="item in pendingItems"
          :key="item.id"
          type="button"
          class="btn-secondary"
          @click="emit('open-config', item.id)"
        >
          <ProviderIcon :provider-id="item.id" class="!h-4 !w-4" />
          <span>{{ item.label }}</span>
        </button>
      </div>
    </section>

    <!-- 需处理队列 -->
    <section v-if="attentionItems.length > 0" class="space-y-2.5">
      <div class="flex items-center justify-between px-0.5">
        <div class="flex items-center gap-2">
          <span class="h-2 w-2 rounded-full bg-accent" />
          <h2 class="text-[12px] font-semibold text-ink">需处理</h2>
          <span class="font-mono text-[11px] text-accent tabular-nums">
            {{ attentionItems.length }}
          </span>
        </div>
        <span class="text-[11px] text-sub">异常、凭证失效或低于阈值</span>
      </div>

      <div class="space-y-2">
        <div
          v-for="row in attentionItems"
          :key="row.id"
          class="surface-card flex flex-wrap items-center justify-between gap-3 border-l-3 px-4 py-3 transition hover:border-line-strong"
          :class="row.tone === 'danger' ? '!border-l-error' : '!border-l-accent'"
        >
          <button
            type="button"
            class="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
            @click="emit('select-provider', row.id)"
          >
            <ProviderIcon :provider-id="row.id" class="!h-6 !w-6 shrink-0" />
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <span class="truncate text-[13px] font-semibold text-ink">{{ row.label }}</span>
                <span
                  class="rounded-full border px-2 py-0.5 text-[10px] font-medium"
                  :class="
                    row.tone === 'danger'
                      ? 'border-error/30 bg-error-soft text-error'
                      : 'border-warning/30 bg-warning-soft text-warning'
                  "
                >
                  {{ row.statusText }}
                </span>
              </div>
              <p class="mt-0.5 truncate text-[11px] text-sub">{{ row.hintText }}</p>
            </div>
          </button>

          <div class="flex items-center gap-3">
            <div v-if="row.hasBalance" class="text-right">
              <p class="text-[15px] font-semibold text-ink tabular-nums">
                {{ formatCurrencySymbol(row.currency) }}{{ row.formattedAmount }}
              </p>
              <p v-if="row.thresholdText !== '—'" class="text-[10px] text-sub tabular-nums">
                阈值 {{ formatCurrencySymbol(row.currency) }}{{ row.thresholdText }}
              </p>
            </div>

            <div class="flex items-center gap-1">
              <button
                type="button"
                class="icon-btn"
                title="立即刷新"
                :disabled="isRowRefreshing(row.id)"
                @click="emit('refresh-one', row.id)"
              >
                <span
                  class="i-carbon-renew text-[14px]"
                  :class="{ 'animate-spin': isRowRefreshing(row.id) }"
                />
              </button>
              <button
                type="button"
                class="icon-btn"
                title="打开控制台"
                @click="store.openConsole(row.id)"
              >
                <span class="i-carbon-arrow-up-right text-[14px]" />
              </button>
              <button
                type="button"
                class="btn-secondary !px-2.5 !py-1 !text-[11px]"
                @click="emit('open-config', row.id)"
              >
                处理
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 监控中平台卡片 -->
    <section v-if="normalItems.length > 0" class="space-y-2.5">
      <div class="flex items-center justify-between px-0.5">
        <div class="flex items-center gap-2">
          <span class="h-2 w-2 rounded-full bg-primary" />
          <h2 class="text-[12px] font-semibold text-ink">监控中</h2>
          <span class="font-mono text-[11px] text-sub tabular-nums">{{ normalItems.length }}</span>
        </div>
        <span class="text-[11px] text-mute">点击卡片查看构成与近期波动</span>
      </div>

      <div class="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <article
          v-for="row in normalItems"
          :key="row.id"
          class="group surface-card flex cursor-pointer flex-col justify-between p-4 transition hover:border-line-strong"
          @click="emit('select-provider', row.id)"
        >
          <div class="flex items-start justify-between gap-2">
            <div class="flex min-w-0 items-center gap-2.5">
              <div
                class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-sec"
              >
                <ProviderIcon :provider-id="row.id" class="!h-5 !w-5" />
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-1.5">
                  <h3 class="truncate text-[13px] font-semibold text-ink">{{ row.label }}</h3>
                  <span
                    v-if="row.isCloudAccount"
                    class="rounded border border-line bg-sec px-1.5 py-0.5 text-[9px] text-sub"
                    title="查询的是云厂商整个主账号余额"
                  >
                    云账户
                  </span>
                </div>
                <span class="text-[10px] text-sub">更新于 {{ row.timeText }}</span>
              </div>
            </div>

            <div class="flex items-center gap-0.5 opacity-70 transition group-hover:opacity-100" @click.stop>
              <button
                type="button"
                class="icon-btn"
                title="刷新该平台"
                :disabled="isRowRefreshing(row.id)"
                @click="emit('refresh-one', row.id)"
              >
                <span
                  class="i-carbon-renew text-[13px]"
                  :class="{ 'animate-spin': isRowRefreshing(row.id) }"
                />
              </button>
              <button
                type="button"
                class="icon-btn"
                title="打开控制台"
                @click="store.openConsole(row.id)"
              >
                <span class="i-carbon-arrow-up-right text-[13px]" />
              </button>
              <button
                type="button"
                class="icon-btn"
                title="编辑凭据与阈值"
                @click="emit('open-config', row.id)"
              >
                <span class="i-carbon-settings text-[13px]" />
              </button>
            </div>
          </div>

          <div class="mt-3.5 flex items-baseline justify-between gap-2">
            <div class="flex items-baseline gap-1">
              <span class="text-[14px] font-medium text-primary">
                {{ formatCurrencySymbol(row.currency) }}
              </span>
              <span class="text-[24px] font-semibold leading-none tracking-tight text-ink tabular-nums">
                {{ row.formattedAmount }}
              </span>
            </div>

            <span
              v-if="row.trendText"
              class="rounded-md px-1.5 py-0.5 text-[10px] font-medium tabular-nums"
              :class="row.trendClass"
            >
              {{ row.trendText }}
            </span>
          </div>

          <!-- 诚实的构成比例条与标签 -->
          <div v-if="row.breakdown && row.breakdown.segments.length > 0" class="mt-3 space-y-1.5">
            <div class="flex h-1.5 w-full overflow-hidden rounded-full bg-sec">
              <div
                v-for="seg in row.breakdown.segments"
                :key="seg.kind"
                class="h-full"
                :class="segmentBarClass(seg.kind)"
                :style="{ width: `${Math.max(seg.percent, 4)}%` }"
              />
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2 text-[10px] text-sub">
              <div class="flex flex-wrap items-center gap-2">
                <span
                  v-for="seg in row.breakdown.segments"
                  :key="seg.kind"
                  class="inline-flex items-center gap-1"
                >
                  <span class="h-1.5 w-1.5 rounded-full" :class="segmentBarClass(seg.kind)" />
                  <span>{{ seg.label }}</span>
                  <span class="font-mono text-ink tabular-nums">{{ formatMoney(seg.amount) }}</span>
                </span>
              </div>
              <span v-if="row.threshold !== undefined" class="font-mono text-mute tabular-nums">
                阈值 {{ formatCurrencySymbol(row.currency) }}{{ row.thresholdText }}
              </span>
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- 未接入平台 -->
    <section
      v-if="configuredCount > 0 && pendingItems.length > 0"
      class="surface-card flex flex-wrap items-center gap-2 px-4 py-3"
    >
      <span class="mr-1 text-[11px] text-sub">未接入 ({{ pendingItems.length }})</span>
      <button
        v-for="item in pendingItems"
        :key="item.id"
        type="button"
        class="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line bg-sec px-2.5 py-1 text-[11px] text-sub transition hover:border-line-strong hover:text-ink"
        @click="emit('open-config', item.id)"
      >
        <ProviderIcon :provider-id="item.id" class="!h-3.5 !w-3.5" />
        <span>{{ item.label }}</span>
        <span class="i-carbon-add text-[11px] text-mute" />
      </button>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import ProviderIcon from './ProviderIcon.vue'
import {
  analyzeProviderBreakdown,
  buildCurrencySummaries,
  type AnalyzedBreakdown,
  type ScopeFilter,
  type SegmentKind,
} from '../shared/balance-analytics'
import { formatCurrencySymbol, formatMoney } from '../shared/format'
import {
  BALANCE_SCOPE,
  PROVIDER_META,
  type ProviderId,
} from '../shared/provider'
import { buildProviderGroups, type ProviderBoardItem } from '../shared/provider-board'
import { useProvidersStore, type ProviderCardModel } from '../stores/providers'
import { computeTrend, getSnapshots } from '../utils/balance-history'

interface Props {
  scopeFilter: ScopeFilter
  refreshingIds: Record<string, boolean>
}

const props = defineProps<Props>()

const emit = defineEmits<{
  'select-provider': [providerId: ProviderId]
  'open-config': [providerId: ProviderId]
  'refresh-one': [providerId: ProviderId]
}>()

interface EnrichedRow extends ProviderBoardItem {
  currency: string
  hasBalance: boolean
  isCloudAccount: boolean
  formattedAmount: string
  threshold: number | undefined
  breakdown: AnalyzedBreakdown | null
  trendText: string
  trendClass: string
}

const store = useProvidersStore()

function matchesScope(providerId: ProviderId): boolean {
  if (props.scopeFilter === 'all') return true
  return PROVIDER_META[providerId].balanceScope === BALANCE_SCOPE.LLM
}

const scopedCards = computed(() =>
  store.cards.filter((card) => matchesScope(card.id)),
)

const summaries = computed(() =>
  buildCurrencySummaries(
    store.cards.map((card) => ({
      id: card.id,
      label: card.label,
      balance: card.result.balance,
    })),
    props.scopeFilter,
  ),
)

const hasCloudAccountInScope = computed(() =>
  scopedCards.value.some(
    (card) =>
      card.result.balance !== null &&
      PROVIDER_META[card.id].balanceScope === BALANCE_SCOPE.CLOUD_ACCOUNT,
  ),
)

const groups = computed(() => buildProviderGroups(scopedCards.value, store.settings.thresholds))

function enrich(item: ProviderBoardItem, cardsById: Map<ProviderId, ProviderCardModel>): EnrichedRow {
  const card = cardsById.get(item.id)
  const balance = card?.result.balance ?? null
  const currency = balance?.currency ?? PROVIDER_META[item.id].currency
  const meta = PROVIDER_META[item.id]

  void store.historyTick
  const trend = computeTrend(getSnapshots(item.id))
  let trendText = ''
  let trendClass = 'bg-sec text-mute'
  if (trend.delta !== null) {
    if (trend.direction === 'up') {
      trendText = `+${formatMoney(trend.delta)}`
      trendClass = 'bg-success-soft text-success'
    } else if (trend.direction === 'down') {
      trendText = `-${formatMoney(Math.abs(trend.delta))}`
      trendClass = 'bg-warning-soft text-warning'
    } else {
      trendText = '持平'
    }
  }

  return {
    ...item,
    currency,
    hasBalance: balance !== null,
    isCloudAccount: meta.balanceScope === BALANCE_SCOPE.CLOUD_ACCOUNT,
    formattedAmount: balance !== null ? formatMoney(balance.available) : '—',
    threshold: store.settings.thresholds[item.id],
    breakdown: balance ? analyzeProviderBreakdown(item.id, balance) : null,
    trendText,
    trendClass,
  }
}

const attentionItems = computed(() => {
  const map = new Map(store.cards.map((c) => [c.id, c]))
  return groups.value[0].items.map((item) => enrich(item, map))
})

const normalItems = computed(() => {
  const map = new Map(store.cards.map((c) => [c.id, c]))
  return groups.value[1].items.map((item) => enrich(item, map))
})

const pendingItems = computed(() => groups.value[2].items)

const configuredCount = computed(() => attentionItems.value.length + normalItems.value.length)

function isRowRefreshing(providerId: ProviderId): boolean {
  return store.isRefreshing || Boolean(props.refreshingIds[providerId])
}

function segmentBarClass(kind: SegmentKind): string {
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
</script>
