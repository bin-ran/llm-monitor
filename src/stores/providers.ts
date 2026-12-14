import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import type { BackupActionResult } from '../shared/backup'
import { recordSnapshots } from '../utils/balance-history'
import {
  DEFAULT_SETTINGS,
  PROVIDER_IDS,
  PROVIDER_META,
  PROVIDER_STATUS,
  type AppConfigView,
  type AppSettings,
  type LoginResult,
  type ProviderCredential,
  type ProviderCredentialState,
  type ProviderId,
  type ProviderResult,
} from '../shared/provider'

export interface ProviderCardModel {
  id: ProviderId
  label: string
  homepage: string
  result: ProviderResult
  hasCredential: boolean
  credentialPreview: string
}

function createInitialResults(): Record<ProviderId, ProviderResult> {
  const results = {} as Record<ProviderId, ProviderResult>
  for (const providerId of PROVIDER_IDS) {
    results[providerId] = {
      providerId,
      status: PROVIDER_STATUS.IDLE,
      balance: null,
      errorMessage: '',
      updatedAt: 0,
    }
  }
  return results
}

function createInitialCredentialStates(): Record<ProviderId, ProviderCredentialState> {
  const states = {} as Record<ProviderId, ProviderCredentialState>
  for (const providerId of PROVIDER_IDS) {
    states[providerId] = {
      providerId,
      hasCredential: false,
      credentialPreview: '',
    }
  }
  return states
}

export const useProvidersStore = defineStore('providers', () => {
  const results = ref<Record<ProviderId, ProviderResult>>(createInitialResults())
  const credentialStates = ref<Record<ProviderId, ProviderCredentialState>>(
    createInitialCredentialStates(),
  )
  const settings = ref<AppSettings>({ ...DEFAULT_SETTINGS, thresholds: {} })
  const configPath = ref('')
  const isEncryptionAvailable = ref(true)
  const isRefreshing = ref(false)
  const lastUpdatedAt = ref(0)
  const hasInitialRefresh = ref(false)
  const historyTick = ref(0)

  const cards = computed<ProviderCardModel[]>(() =>
    PROVIDER_IDS.map((providerId) => {
      const meta = PROVIDER_META[providerId]
      const credentialState = credentialStates.value[providerId]

      return {
        id: providerId,
        label: meta.label,
        homepage: meta.homepage,
        result: results.value[providerId],
        hasCredential: credentialState.hasCredential,
        credentialPreview: credentialState.credentialPreview,
      }
    }),
  )

  /** 仅已配置凭据的平台，总览页不展示未配置的平台卡片 */
  const configuredCards = computed<ProviderCardModel[]>(() =>
    cards.value.filter((card) => card.hasCredential),
  )

  const configuredCount = computed(() => configuredCards.value.length)

  function applyConfig(config: AppConfigView): void {
    for (const provider of config.providers) {
      credentialStates.value[provider.providerId] = provider
    }
    settings.value = config.settings
    configPath.value = config.configPath
    isEncryptionAvailable.value = config.isEncryptionAvailable
  }

  function applyResults(list: ProviderResult[]): void {
    for (const result of list) {
      results.value[result.providerId] = result
    }
    recordSnapshots(list)
    historyTick.value += 1
    lastUpdatedAt.value = Date.now()
  }

  async function init(): Promise<void> {
    applyConfig(await window.llmMonitor.getConfig())
  }

  /** 首次进入时自动初始化并拉取一次余额，避免视图切换时重复打接口 */
  async function ensureReady(): Promise<void> {
    await init()
    if (!hasInitialRefresh.value) {
      hasInitialRefresh.value = true
      await refresh()
    }
  }

  async function refresh(): Promise<void> {
    if (isRefreshing.value) return
    isRefreshing.value = true
    try {
      applyResults(await window.llmMonitor.refreshBalances())
      hasInitialRefresh.value = true
    } finally {
      isRefreshing.value = false
    }
  }

  /** 只刷新一个平台，并立刻更新该卡片 */
  async function refreshOne(providerId: ProviderId): Promise<ProviderResult> {
    const result = await window.llmMonitor.refreshProvider(providerId)
    results.value[providerId] = result
    recordSnapshots([result])
    historyTick.value += 1
    lastUpdatedAt.value = Date.now()
    return result
  }

  async function saveCredential(
    providerId: ProviderId,
    values: ProviderCredential,
  ): Promise<void> {
    applyConfig(await window.llmMonitor.saveCredential(providerId, values))
    await refresh()
  }

  async function removeCredential(providerId: ProviderId): Promise<void> {
    applyConfig(await window.llmMonitor.removeCredential(providerId))
  }

  async function saveSettings(patch: Partial<AppSettings>): Promise<void> {
    applyConfig(await window.llmMonitor.updateSettings(patch))
  }

  async function exportBackup(password: string): Promise<BackupActionResult> {
    return window.llmMonitor.exportBackup(password)
  }

  async function importBackup(password: string): Promise<BackupActionResult> {
    const result = await window.llmMonitor.importBackup(password)
    if (result.ok) {
      await init()
      await refresh()
    }
    return result
  }

  async function startLogin(providerId: ProviderId): Promise<LoginResult> {
    const result = await window.llmMonitor.startLogin(providerId)
    await init()
    if (result.ok) await refresh()
    return result
  }

  function openConsole(providerId: ProviderId): void {
    void window.llmMonitor.openConsole(providerId)
  }

  function subscribeBalances(callback: (list: ProviderResult[]) => void): () => void {
    return window.llmMonitor.onBalancesUpdated((list) => {
      applyResults(list)
      callback(list)
    })
  }

  return {
    results,
    settings,
    configPath,
    isEncryptionAvailable,
    isRefreshing,
    lastUpdatedAt,
    historyTick,
    cards,
    configuredCards,
    configuredCount,
    init,
    ensureReady,
    refresh,
    refreshOne,
    saveCredential,
    removeCredential,
    saveSettings,
    exportBackup,
    importBackup,
    startLogin,
    openConsole,
    subscribeBalances,
  }
})
