<template>
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-50 flex justify-end">
      <div class="fixed inset-0 bg-black/50 backdrop-blur-[1px]" @click="emit('close')" />

      <aside
        class="relative z-10 flex h-full w-full max-w-[460px] flex-col border-l border-line bg-surface shadow-2xl"
      >
        <div class="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div class="flex items-center gap-2.5">
            <span class="i-carbon-settings-adjust text-[17px] text-primary" />
            <div>
              <h2 class="text-[15px] font-semibold text-ink">偏好设置</h2>
              <p class="text-[11px] text-sub">刷新节奏、主题外观、加密备份与快捷键</p>
            </div>
          </div>
          <button type="button" class="icon-btn" title="关闭 (Esc)" @click="emit('close')">
            <span class="i-carbon-close text-[16px]" />
          </button>
        </div>

        <div class="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
          <!-- 刷新与外观 -->
          <section class="space-y-2">
            <h3 class="text-[11px] font-semibold text-sub">常规与外观</h3>
            <div class="divide-y divide-line rounded-xl border border-line bg-sec">
              <div class="flex items-center justify-between gap-4 px-4 py-3.5">
                <div>
                  <p class="text-[12px] font-medium text-ink">后台自动刷新</p>
                  <p class="mt-0.5 text-[11px] text-sub">按固定周期静默刷新并检测低余额</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  :aria-checked="isAutoRefreshEnabled"
                  class="relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition"
                  :class="isAutoRefreshEnabled ? 'bg-primary' : 'bg-tertiary'"
                  @click="isAutoRefreshEnabled = !isAutoRefreshEnabled"
                >
                  <span
                    class="inline-block h-3.5 w-3.5 rounded-full bg-on-primary transition-transform"
                    :class="isAutoRefreshEnabled ? 'translate-x-4.5' : 'translate-x-1'"
                  />
                </button>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                <p class="text-[12px] font-medium text-ink">刷新周期</p>
                <div class="inline-flex rounded-lg border border-line bg-bg p-0.5">
                  <button
                    v-for="option in intervalOptions"
                    :key="option"
                    type="button"
                    class="cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium transition"
                    :class="
                      option === store.settings.refreshIntervalSeconds
                        ? 'bg-surface text-ink shadow-[var(--color-shadow)]'
                        : 'text-sub hover:text-ink'
                    "
                    @click="onSelectInterval(option)"
                  >
                    {{ formatIntervalLabel(option) }}
                  </button>
                </div>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                <p class="text-[12px] font-medium text-ink">主题外观</p>
                <ThemeSwitch />
              </div>
            </div>
          </section>

          <!-- 加密备份 -->
          <section class="space-y-2">
            <h3 class="text-[11px] font-semibold text-sub">加密配置备份</h3>
            <div class="space-y-3 rounded-xl border border-line bg-sec p-4">
              <p class="text-[11px] leading-relaxed text-sub">
                使用密码加密导出全部凭据与阈值，忘记密码无法找回。导入将替换当前本机配置。
              </p>

              <div class="relative">
                <input
                  v-model="backupPassword"
                  :type="isBackupPasswordVisible ? 'text' : 'password'"
                  placeholder="备份密码（至少 8 位）"
                  class="field-input !bg-surface pr-9 font-mono"
                />
                <button
                  type="button"
                  class="icon-btn absolute right-1.5 top-1/2 -translate-y-1/2"
                  @click="isBackupPasswordVisible = !isBackupPasswordVisible"
                >
                  <span v-if="isBackupPasswordVisible" class="i-carbon-view-off text-[14px]" />
                  <span v-else class="i-carbon-view text-[14px]" />
                </button>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  class="btn"
                  :disabled="!isBackupPasswordValid || isBackingUp"
                  @click="onExportBackup"
                >
                  <span class="i-carbon-download text-[13px]" />
                  <span>导出备份</span>
                </button>

                <button
                  v-if="!confirmingImport"
                  type="button"
                  class="btn-secondary"
                  :disabled="!isBackupPasswordValid || isBackingUp"
                  @click="confirmingImport = true"
                >
                  <span class="i-carbon-upload text-[13px]" />
                  <span>导入恢复</span>
                </button>

                <div v-else class="flex items-center gap-1.5">
                  <button
                    type="button"
                    class="cursor-pointer rounded-lg bg-error px-3 py-1.5 text-[11px] font-medium text-white transition hover:opacity-90 disabled:opacity-45"
                    :disabled="isBackingUp"
                    @click="onImportBackup"
                  >
                    确认覆盖本机配置
                  </button>
                  <button
                    type="button"
                    class="btn-secondary !px-2.5 !py-1.5 !text-[11px]"
                    @click="confirmingImport = false"
                  >
                    取消
                  </button>
                </div>
              </div>

              <div
                v-if="backupMessage"
                class="flex items-start gap-2 rounded-lg border px-3 py-2 text-[12px]"
                :class="
                  backupOk
                    ? 'border-success/30 bg-success-soft text-success'
                    : 'border-error/30 bg-error-soft text-error'
                "
              >
                <span
                  :class="backupOk ? 'i-carbon-checkmark-filled' : 'i-carbon-warning-filled'"
                  class="mt-0.5 shrink-0 text-[14px]"
                />
                <span class="break-words">{{ backupMessage }}</span>
              </div>
            </div>
          </section>

          <!-- 本机存储与安全 -->
          <section class="space-y-2">
            <h3 class="text-[11px] font-semibold text-sub">本机存储与安全</h3>
            <div class="divide-y divide-line rounded-xl border border-line bg-sec">
              <div class="flex items-center justify-between gap-3 px-4 py-3">
                <div class="min-w-0 flex-1">
                  <p class="text-[11px] font-medium text-ink">配置文件路径</p>
                  <p class="mt-0.5 truncate font-mono text-[10px] text-sub" :title="store.configPath">
                    {{ store.configPath || '—' }}
                  </p>
                </div>
                <button
                  type="button"
                  class="btn-secondary shrink-0 !px-2.5 !py-1 !text-[11px]"
                  :disabled="!store.configPath"
                  @click="onCopyPath"
                >
                  <span
                    :class="copied ? 'i-carbon-checkmark text-success' : 'i-carbon-copy'"
                    class="text-[12px]"
                  />
                  <span>{{ copied ? '已复制' : '复制' }}</span>
                </button>
              </div>

              <div class="flex items-center justify-between gap-3 px-4 py-3">
                <span class="text-[11px] font-medium text-ink">凭据加密状态</span>
                <span
                  class="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium"
                  :class="
                    store.isEncryptionAvailable
                      ? 'border-success/30 bg-success-soft text-success'
                      : 'border-error/30 bg-error-soft text-error'
                  "
                >
                  <span
                    :class="store.isEncryptionAvailable ? 'i-carbon-locked' : 'i-carbon-unlocked'"
                    class="text-[11px]"
                  />
                  <span>{{ store.isEncryptionAvailable ? '系统密钥环已启用' : '明文降级' }}</span>
                </span>
              </div>
            </div>
          </section>

          <!-- 快捷键 -->
          <section class="space-y-2">
            <h3 class="text-[11px] font-semibold text-sub">快捷键</h3>
            <div class="grid grid-cols-2 gap-2 rounded-xl border border-line bg-sec p-3 text-[11px]">
              <div class="flex items-center justify-between">
                <span class="text-sub">全部总览</span>
                <kbd class="rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-[10px]">
                  0
                </kbd>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-sub">切换平台</span>
                <kbd class="rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-[10px]">
                  1 - 7
                </kbd>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-sub">立即刷新</span>
                <kbd class="rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-[10px]">
                  Ctrl+R
                </kbd>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-sub">关闭抽屉</span>
                <kbd class="rounded border border-line bg-surface px-1.5 py-0.5 font-mono text-[10px]">
                  Esc
                </kbd>
              </div>
            </div>
          </section>
        </div>
      </aside>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import ThemeSwitch from './ThemeSwitch.vue'
import { REFRESH_INTERVAL_OPTIONS } from '../shared/provider'
import { useProvidersStore } from '../stores/providers'

interface Props {
  open: boolean
}

const props = defineProps<Props>()

const emit = defineEmits<{
  close: []
}>()

const store = useProvidersStore()

const backupPassword = ref('')
const isBackupPasswordVisible = ref(false)
const isBackingUp = ref(false)
const confirmingImport = ref(false)
const backupMessage = ref('')
const backupOk = ref(true)
const copied = ref(false)

const intervalOptions = REFRESH_INTERVAL_OPTIONS

const isBackupPasswordValid = computed(() => backupPassword.value.trim().length >= 8)

const isAutoRefreshEnabled = computed({
  get: () => store.settings.autoRefreshEnabled,
  set: (value: boolean) => {
    void store.saveSettings({ autoRefreshEnabled: value })
  },
})

function formatIntervalLabel(seconds: number): string {
  if (seconds < 60) return `${seconds}秒`
  if (seconds < 3600) return `${Math.round(seconds / 60)}分钟`
  return `${Math.round(seconds / 3600)}小时`
}

function onSelectInterval(seconds: number): void {
  void store.saveSettings({ refreshIntervalSeconds: seconds })
}

async function onExportBackup(): Promise<void> {
  backupMessage.value = ''
  isBackingUp.value = true
  try {
    const result = await store.exportBackup(backupPassword.value)
    backupOk.value = result.ok
    backupMessage.value = result.message
  } catch (error) {
    backupOk.value = false
    backupMessage.value = error instanceof Error ? error.message : '导出失败'
  } finally {
    isBackingUp.value = false
  }
}

async function onImportBackup(): Promise<void> {
  backupMessage.value = ''
  isBackingUp.value = true
  try {
    const result = await store.importBackup(backupPassword.value)
    backupOk.value = result.ok
    backupMessage.value = result.message
    confirmingImport.value = false
  } catch (error) {
    backupOk.value = false
    backupMessage.value = error instanceof Error ? error.message : '导入失败'
  } finally {
    isBackingUp.value = false
  }
}

async function onCopyPath(): Promise<void> {
  if (!store.configPath) return
  try {
    await navigator.clipboard.writeText(store.configPath)
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 2000)
  } catch {
    copied.value = false
  }
}

watch(
  () => props.open,
  (next) => {
    if (!next) confirmingImport.value = false
  },
)
</script>
