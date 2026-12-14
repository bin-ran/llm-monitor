<template>
  <AppShell>
    <template #toolbar-left>
      <div
        class="inline-flex items-center rounded-lg border border-line bg-sec p-0.5"
        title="部分云平台（千问 / TokenHub）接口返回整个云账号余额，切换可单独查看模型专用额度"
      >
        <button
          type="button"
          class="cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium transition"
          :class="
            scopeFilter === 'all'
              ? 'bg-surface text-ink shadow-[var(--color-shadow)]'
              : 'text-sub hover:text-ink'
          "
          @click="setScopeFilter('all')"
        >
          全部账户
        </button>
        <button
          type="button"
          class="cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium transition"
          :class="
            scopeFilter === 'llm'
              ? 'bg-surface text-ink shadow-[var(--color-shadow)]'
              : 'text-sub hover:text-ink'
          "
          @click="setScopeFilter('llm')"
        >
          仅模型额度
        </button>
      </div>
    </template>

    <template #toolbar-right>
      <button
        type="button"
        class="btn-secondary !px-2.5 !py-1 !text-[11px]"
        title="刷新全部余额 (Ctrl+R)"
        :disabled="store.isRefreshing"
        @click="onRefreshAll"
      >
        <span
          class="i-carbon-renew text-[13px]"
          :class="{ 'animate-spin text-primary': store.isRefreshing }"
        />
        <span>{{ store.isRefreshing ? '刷新中…' : '刷新' }}</span>
      </button>

      <button
        type="button"
        class="btn-secondary !px-2.5 !py-1 !text-[11px]"
        title="偏好设置 (,)"
        @click="isPreferencesOpen = true"
      >
        <span class="i-carbon-settings-adjust text-[13px]" />
        <span>偏好</span>
      </button>
    </template>

    <!-- 左侧平台健康导航栏 -->
    <aside class="flex w-60 shrink-0 flex-col border-r border-line bg-surface">
      <div class="p-2.5">
        <button
          type="button"
          class="relative flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition"
          :class="
            activeProviderId === null
              ? 'bg-sec font-semibold text-ink'
              : 'text-sub hover:bg-sec/60 hover:text-ink'
          "
          @click="selectProvider(null)"
        >
          <span
            v-if="activeProviderId === null"
            class="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-primary"
          />
          <div class="flex items-center gap-2.5">
            <span class="i-carbon-dashboard text-[16px] text-primary" />
            <span class="text-[13px]">全部总览</span>
          </div>
          <div class="flex items-center gap-1.5">
            <span
              v-if="attentionCount > 0"
              class="rounded-full bg-warning-soft px-1.5 py-0.5 font-mono text-[10px] text-warning tabular-nums"
            >
              {{ attentionCount }} 告警
            </span>
            <span class="font-mono text-[11px] text-mute tabular-nums">
              {{ store.configuredCount }}/{{ store.cards.length }}
            </span>
          </div>
        </button>
      </div>

      <div class="flex items-center justify-between px-4 pb-1.5 pt-1 text-[10px] font-medium text-mute">
        <span>接入平台</span>
        <span class="font-mono">1-7</span>
      </div>

      <div class="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2.5 pb-3">
        <button
          v-for="(card, index) in store.cards"
          :key="card.id"
          type="button"
          class="group relative flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition"
          :class="
            activeProviderId === card.id
              ? 'bg-sec text-ink'
              : 'text-sub hover:bg-sec/60 hover:text-ink'
          "
          @click="selectProvider(card.id)"
        >
          <span
            v-if="activeProviderId === card.id"
            class="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-primary"
          />

          <div class="flex min-w-0 items-center gap-2.5">
            <ProviderIcon :provider-id="card.id" class="!h-5 !w-5 shrink-0" />
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span
                  class="truncate text-[12px]"
                  :class="activeProviderId === card.id ? 'font-semibold text-ink' : 'font-medium'"
                >
                  {{ card.label }}
                </span>
                <span
                  v-if="isCloudAccount(card.id)"
                  class="rounded bg-tertiary px-1 py-0.5 text-[9px] leading-none text-sub"
                  title="云厂商主账号余额"
                >
                  云
                </span>
              </div>
              <span class="font-mono text-[10px] text-mute opacity-0 transition group-hover:opacity-100">
                快捷键 {{ index + 1 }}
              </span>
            </div>
          </div>

          <div class="flex shrink-0 items-center gap-1.5">
            <span class="text-[11px] font-medium tabular-nums" :class="sidebarValueClass(card.id)">
              {{ sidebarValueText(card.id) }}
            </span>
            <span class="h-1.5 w-1.5 rounded-full" :class="sidebarDotClass(card.id)" />
          </div>
        </button>
      </div>
    </aside>

    <!-- 右侧主视图画布 -->
    <main class="min-w-0 flex-1 overflow-y-auto p-6">
      <div class="mx-auto w-full max-w-[920px]">
        <OverviewBoard
          v-if="activeProviderId === null"
          :scope-filter="scopeFilter"
          :refreshing-ids="refreshingIds"
          @select-provider="selectProvider"
          @open-config="openProviderConfig"
          @refresh-one="onRefreshOne"
        />
        <ProviderDetailPanel
          v-else
          :provider-id="activeProviderId"
          :refreshing-ids="refreshingIds"
          @open-config="openProviderConfig"
          @refresh-one="onRefreshOne"
        />
      </div>
    </main>

    <!-- 底部状态栏 -->
    <template #footer>
      <div class="flex items-center gap-4">
        <button
          type="button"
          class="inline-flex cursor-pointer items-center gap-1.5 transition hover:text-ink"
          @click="isAutoRefreshEnabled = !isAutoRefreshEnabled"
        >
          <span
            class="h-1.5 w-1.5 rounded-full"
            :class="isAutoRefreshEnabled ? 'bg-primary' : 'bg-mute'"
          />
          <span>
            {{
              isAutoRefreshEnabled
                ? `自动刷新 · 每 ${formatInterval(store.settings.refreshIntervalSeconds)}`
                : '自动刷新已暂停'
            }}
          </span>
        </button>

        <span class="inline-flex items-center gap-1 text-mute">
          <span
            :class="
              store.isEncryptionAvailable ? 'i-carbon-locked text-success' : 'i-carbon-unlocked text-error'
            "
            class="text-[11px]"
          />
          <span>{{ store.isEncryptionAvailable ? 'DPAPI 加密' : '未加密' }}</span>
        </span>
      </div>

      <div class="flex items-center gap-4">
        <span class="hidden text-mute md:inline">0 总览 · 1-7 平台 · Ctrl+R 刷新 · , 偏好</span>
        <span class="font-mono text-sub tabular-nums">同步 {{ lastUpdatedText }}</span>
      </div>
    </template>

    <!-- 滑出抽屉 -->
    <ProviderDrawer :provider-id="editingProviderId" @close="editingProviderId = null" />
    <PreferencesDrawer :open="isPreferencesOpen" @close="isPreferencesOpen = false" />
  </AppShell>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AppShell from '../components/AppShell.vue'
import OverviewBoard from '../components/OverviewBoard.vue'
import PreferencesDrawer from '../components/PreferencesDrawer.vue'
import ProviderDetailPanel from '../components/ProviderDetailPanel.vue'
import ProviderDrawer from '../components/ProviderDrawer.vue'
import ProviderIcon from '../components/ProviderIcon.vue'
import type { ScopeFilter } from '../shared/balance-analytics'
import { formatCurrencySymbol } from '../shared/format'
import {
  BALANCE_SCOPE,
  PROVIDER_IDS,
  PROVIDER_META,
  PROVIDER_STATUS,
  type ProviderId,
} from '../shared/provider'
import { buildProviderGroups } from '../shared/provider-board'
import { useProvidersStore } from '../stores/providers'
import { formatTime } from '../utils/format'

const SCOPE_KEY = 'llm-monitor:scope-filter'

const store = useProvidersStore()
const route = useRoute()
const router = useRouter()

const activeProviderId = ref<ProviderId | null>(null)
const editingProviderId = ref<ProviderId | null>(null)
const isPreferencesOpen = ref(false)
const scopeFilter = ref<ScopeFilter>(loadScopeFilter())
const refreshingIds = reactive<Record<string, boolean>>({})

let unsubscribe: (() => void) | null = null

function loadScopeFilter(): ScopeFilter {
  return localStorage.getItem(SCOPE_KEY) === 'llm' ? 'llm' : 'all'
}

function setScopeFilter(next: ScopeFilter): void {
  scopeFilter.value = next
  localStorage.setItem(SCOPE_KEY, next)
}

function isProviderId(value: unknown): value is ProviderId {
  return typeof value === 'string' && (PROVIDER_IDS as readonly string[]).includes(value)
}

function isCloudAccount(providerId: ProviderId): boolean {
  return PROVIDER_META[providerId].balanceScope === BALANCE_SCOPE.CLOUD_ACCOUNT
}

const attentionCount = computed(
  () => buildProviderGroups(store.cards, store.settings.thresholds)[0].items.length,
)

const isAutoRefreshEnabled = computed({
  get: () => store.settings.autoRefreshEnabled,
  set: (value: boolean) => {
    void store.saveSettings({ autoRefreshEnabled: value })
  },
})

const lastUpdatedText = computed(() => formatTime(store.lastUpdatedAt))

function formatInterval(seconds: number): string {
  if (seconds < 60) return `${seconds}s`
  if (seconds < 3600) return `${Math.round(seconds / 60)}m`
  return `${Math.round(seconds / 3600)}h`
}

function isLowBalance(providerId: ProviderId): boolean {
  const card = store.cards.find((c) => c.id === providerId)
  const threshold = store.settings.thresholds[providerId]
  return (
    threshold !== undefined &&
    card?.result.balance !== null &&
    card?.result.balance !== undefined &&
    card.result.balance.available < threshold
  )
}

function sidebarValueText(providerId: ProviderId): string {
  const card = store.cards.find((c) => c.id === providerId)
  if (!card || !card.hasCredential) return '未配置'
  if (card.result.status === PROVIDER_STATUS.INVALID_CREDENTIAL) return '失效'
  if (card.result.status === PROVIDER_STATUS.ERROR) return '异常'
  if (card.result.balance) {
    return `${formatCurrencySymbol(card.result.balance.currency)}${card.result.balance.available.toFixed(0)}`
  }
  return '待查'
}

function sidebarValueClass(providerId: ProviderId): string {
  const card = store.cards.find((c) => c.id === providerId)
  if (!card || !card.hasCredential) return 'text-mute'
  if (card.result.status === PROVIDER_STATUS.INVALID_CREDENTIAL) return 'text-warning'
  if (card.result.status === PROVIDER_STATUS.ERROR) return 'text-error'
  if (isLowBalance(providerId)) return 'text-accent'
  return 'text-ink'
}

function sidebarDotClass(providerId: ProviderId): string {
  const card = store.cards.find((c) => c.id === providerId)
  if (!card || !card.hasCredential) return 'bg-mute/50'
  if (card.result.status === PROVIDER_STATUS.ERROR) return 'bg-error'
  if (card.result.status === PROVIDER_STATUS.INVALID_CREDENTIAL || isLowBalance(providerId)) {
    return 'bg-accent'
  }
  if (card.result.status === PROVIDER_STATUS.OK) return 'bg-primary'
  return 'bg-mute'
}

function selectProvider(providerId: ProviderId | null): void {
  activeProviderId.value = providerId
}

function openProviderConfig(providerId: ProviderId): void {
  editingProviderId.value = providerId
}

async function onRefreshAll(): Promise<void> {
  await store.refresh()
}

async function onRefreshOne(providerId: ProviderId): Promise<void> {
  if (store.isRefreshing || refreshingIds[providerId]) return
  refreshingIds[providerId] = true
  try {
    await store.refreshOne(providerId)
  } finally {
    refreshingIds[providerId] = false
  }
}

function applyRouteIntent(): void {
  const { provider, edit, drawer } = route.query
  let handled = false

  if (isProviderId(provider)) {
    activeProviderId.value = provider
    if (edit === '1') editingProviderId.value = provider
    handled = true
  }
  if (drawer === 'preferences') {
    isPreferencesOpen.value = true
    handled = true
  }

  if (handled) {
    void router.replace({ path: '/', query: {} })
  }
}

function isInputFocused(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable
}

function onKeyDown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    if (editingProviderId.value) {
      editingProviderId.value = null
      return
    }
    if (isPreferencesOpen.value) {
      isPreferencesOpen.value = false
    }
    return
  }

  if (((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'r') || event.key === 'F5') {
    event.preventDefault()
    void onRefreshAll()
    return
  }

  if (isInputFocused(event.target) || event.ctrlKey || event.metaKey || event.altKey) return

  if (event.key === '0') {
    selectProvider(null)
    return
  }

  if (event.key === ',') {
    isPreferencesOpen.value = !isPreferencesOpen.value
    return
  }

  const num = Number.parseInt(event.key, 10)
  if (num >= 1 && num <= PROVIDER_IDS.length) {
    selectProvider(PROVIDER_IDS[num - 1])
  }
}

watch(
  () => route.query,
  () => applyRouteIntent(),
)

onMounted(async () => {
  applyRouteIntent()
  window.addEventListener('keydown', onKeyDown)
  unsubscribe = store.subscribeBalances(() => {})
  await store.ensureReady()
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeyDown)
  unsubscribe?.()
})
</script>
