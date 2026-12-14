<template>
  <Teleport to="body">
    <div v-if="providerId" class="fixed inset-0 z-50 flex justify-end">
      <div class="fixed inset-0 bg-black/50 backdrop-blur-[1px]" @click="emit('close')" />

      <aside
        class="relative z-10 flex h-full w-full max-w-[460px] flex-col border-l border-line bg-surface shadow-2xl"
      >
        <!-- 抽屉头 -->
        <div class="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div class="flex min-w-0 items-center gap-3">
            <div
              class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-sec"
            >
              <ProviderIcon :provider-id="providerId" class="!h-5 !w-5" />
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <h2 class="truncate text-[15px] font-semibold text-ink">{{ meta.label }}</h2>
                <span class="rounded border border-line bg-sec px-1.5 py-0.5 text-[10px] text-sub">
                  {{ credentialKindLabel }}
                </span>
              </div>
              <p class="truncate text-[11px] text-sub">配置凭据与低余额告警阈值</p>
            </div>
          </div>

          <button type="button" class="icon-btn" title="关闭 (Esc)" @click="emit('close')">
            <span class="i-carbon-close text-[16px]" />
          </button>
        </div>

        <!-- 抽屉主体 -->
        <div class="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
          <!-- 口径与获取说明 -->
          <div class="space-y-1.5 rounded-xl border border-line bg-sec p-3.5 text-[11px] leading-relaxed">
            <p class="text-ink">{{ meta.credentialHint }}</p>
            <p class="text-sub">统计口径：{{ meta.accountingNote }}</p>
            <button
              type="button"
              class="inline-flex cursor-pointer items-center gap-1 pt-0.5 font-medium text-primary hover:underline"
              @click="store.openConsole(providerId)"
            >
              <span>打开 {{ meta.label }} 官方控制台</span>
              <span class="i-carbon-arrow-up-right text-[12px]" />
            </button>
          </div>

          <!-- 已保存凭据 + 二次确认删除 -->
          <div
            v-if="card?.hasCredential"
            class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-sec px-3.5 py-2.5"
          >
            <div class="flex min-w-0 items-center gap-2 text-[12px]">
              <span class="i-carbon-locked shrink-0 text-[14px] text-success" />
              <span class="text-sub">已保存</span>
              <span class="truncate font-mono text-ink">
                {{ card.credentialPreview || '已加密存储' }}
              </span>
            </div>

            <div v-if="!confirmingDelete">
              <button
                type="button"
                class="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-error transition hover:bg-error-soft"
                @click="confirmingDelete = true"
              >
                <span class="i-carbon-trash-can text-[12px]" />
                <span>删除</span>
              </button>
            </div>
            <div v-else class="flex items-center gap-1.5">
              <button
                type="button"
                class="cursor-pointer rounded-md bg-error px-2.5 py-1 text-[11px] font-medium text-white transition hover:opacity-90 disabled:opacity-45"
                :disabled="isSaving"
                @click="onDeleteKey"
              >
                确认删除
              </button>
              <button
                type="button"
                class="btn-secondary !px-2 !py-1 !text-[11px]"
                @click="confirmingDelete = false"
              >
                取消
              </button>
            </div>
          </div>

          <!-- 凭据字段 -->
          <div class="space-y-4">
            <div v-for="field in meta.credentialFields" :key="field.key" class="space-y-1.5">
              <label :for="`drawer-${field.key}`" class="block text-[12px] font-medium text-ink">
                {{ field.label }}
              </label>
              <div class="relative">
                <textarea
                  v-if="field.isMultiline"
                  :id="`drawer-${field.key}`"
                  :value="inputValue(field.key)"
                  :placeholder="
                    card?.hasCredential
                      ? '留空保留现有凭据，或输入新值覆盖'
                      : field.placeholder
                  "
                  rows="3"
                  class="field-input resize-y font-mono"
                  @input="onInput(field.key, $event)"
                />
                <input
                  v-else
                  :id="`drawer-${field.key}`"
                  :value="inputValue(field.key)"
                  :type="!field.isSecret || isSecretVisible(field.key) ? 'text' : 'password'"
                  :placeholder="
                    card?.hasCredential ? '输入新凭据以覆盖已保存的值' : field.placeholder
                  "
                  class="field-input font-mono"
                  :class="{ 'pr-9': field.isSecret }"
                  @input="onInput(field.key, $event)"
                />
                <button
                  v-if="field.isSecret && !field.isMultiline"
                  type="button"
                  class="icon-btn absolute right-1.5 top-1/2 -translate-y-1/2"
                  :title="isSecretVisible(field.key) ? '隐藏' : '显示'"
                  @click="toggleSecret(field.key)"
                >
                  <span v-if="isSecretVisible(field.key)" class="i-carbon-view-off text-[14px]" />
                  <span v-else class="i-carbon-view text-[14px]" />
                </button>
              </div>
            </div>

            <!-- 告警阈值 -->
            <div class="space-y-1.5 pt-1">
              <label for="drawer-threshold" class="block text-[12px] font-medium text-ink">
                低余额告警阈值
              </label>
              <div class="flex flex-wrap items-center gap-2">
                <div class="relative w-36">
                  <span
                    class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-[12px] text-sub"
                  >
                    {{ formatCurrencySymbol(currency) }}
                  </span>
                  <input
                    id="drawer-threshold"
                    :value="thresholdValue"
                    type="number"
                    min="0"
                    step="1"
                    placeholder="不告警"
                    class="field-input pl-7 pr-8 font-mono tabular-nums"
                    @change="onThresholdChange"
                  />
                  <span
                    class="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] text-sub"
                  >
                    {{ formatCurrencyUnit(currency) }}
                  </span>
                </div>

                <div class="flex flex-wrap gap-1">
                  <button
                    v-for="preset in THRESHOLD_PRESETS"
                    :key="preset.label"
                    type="button"
                    class="cursor-pointer rounded-md border px-2 py-1 text-[11px] transition"
                    :class="
                      isPresetActive(preset.value)
                        ? 'border-primary bg-primary-soft font-medium text-primary'
                        : 'border-line bg-sec text-sub hover:border-line-strong hover:text-ink'
                    "
                    @click="applyThreshold(preset.value)"
                  >
                    {{ preset.label }}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- 状态反馈 -->
          <div
            v-if="message"
            class="flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-[12px]"
            :class="messageBannerClass"
          >
            <span :class="messageIcon" class="mt-0.5 shrink-0 text-[14px]" />
            <span class="min-w-0 break-words leading-relaxed">{{ message }}</span>
          </div>
        </div>

        <!-- 抽屉底部动作栏 -->
        <div class="flex flex-wrap items-center gap-2 border-t border-line bg-sec px-5 py-3.5">
          <button
            type="button"
            class="btn"
            :disabled="isSaving || !isReadyToSave"
            @click="onSaveKey"
          >
            <span class="i-carbon-checkmark text-[14px]" />
            <span>{{ isSaving ? '保存中…' : '保存并验证' }}</span>
          </button>

          <button
            type="button"
            class="btn-secondary"
            :disabled="isTesting || isSaving"
            @click="onTestConnection"
          >
            <span class="i-carbon-renew text-[13px]" :class="{ 'animate-spin': isTesting }" />
            <span>{{ isTesting ? '测试中…' : '测试连接' }}</span>
          </button>

          <button
            v-if="meta.loginUrl"
            type="button"
            class="btn-secondary ml-auto"
            :disabled="isLoggingIn"
            @click="onStartLogin"
          >
            <span class="i-carbon-login text-[13px]" />
            <span>{{ isLoggingIn ? '等待登录…' : '登录获取' }}</span>
          </button>
        </div>
      </aside>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'

import ProviderIcon from './ProviderIcon.vue'
import { formatCurrencySymbol, formatCurrencyUnit } from '../shared/format'
import {
  CREDENTIAL_KIND,
  PROVIDER_META,
  PROVIDER_STATUS,
  type ProviderCredential,
  type ProviderId,
} from '../shared/provider'
import { useProvidersStore } from '../stores/providers'

interface Props {
  providerId: ProviderId | null
}

const props = defineProps<Props>()

const emit = defineEmits<{
  close: []
}>()

const THRESHOLD_PRESETS: { label: string; value: number | undefined }[] = [
  { label: '不告警', value: undefined },
  { label: '10', value: 10 },
  { label: '50', value: 50 },
  { label: '100', value: 100 },
]

const store = useProvidersStore()

const inputs = reactive<Record<string, string>>({})
const visibleSecrets = reactive<Record<string, boolean>>({})

const isSaving = ref(false)
const isTesting = ref(false)
const isLoggingIn = ref(false)
const confirmingDelete = ref(false)
const message = ref('')
const messageTone = ref<'ok' | 'error' | 'info'>('info')

const meta = computed(() => PROVIDER_META[props.providerId ?? 'deepseek'])
const card = computed(() =>
  props.providerId ? store.cards.find((item) => item.id === props.providerId) : undefined,
)
const currency = computed(() => card.value?.result.balance?.currency ?? meta.value.currency)

const credentialKindLabel = computed(() => {
  switch (meta.value.credentialKind) {
    case CREDENTIAL_KIND.API_KEY:
      return 'API Key'
    case CREDENTIAL_KIND.COOKIE:
      return 'Cookie 登录态'
    case CREDENTIAL_KIND.ACCESS_KEY:
      return '云厂商密钥'
    default:
      return '凭据'
  }
})

const isReadyToSave = computed(() => {
  if (!props.providerId) return false
  return meta.value.credentialFields.every((field) => inputValue(field.key).trim().length > 0)
})

const thresholdValue = computed<number | ''>(() =>
  props.providerId ? (store.settings.thresholds[props.providerId] ?? '') : '',
)

const messageBannerClass = computed(() => {
  if (messageTone.value === 'ok') return 'border-success/30 bg-success-soft text-success'
  if (messageTone.value === 'error') return 'border-error/30 bg-error-soft text-error'
  return 'border-line bg-sec text-sub'
})

const messageIcon = computed(() => {
  if (messageTone.value === 'ok') return 'i-carbon-checkmark-filled'
  if (messageTone.value === 'error') return 'i-carbon-warning-filled'
  return 'i-carbon-information'
})

function inputKey(fieldKey: string): string {
  return `${props.providerId ?? ''}.${fieldKey}`
}

function inputValue(fieldKey: string): string {
  return inputs[inputKey(fieldKey)] ?? ''
}

function isSecretVisible(fieldKey: string): boolean {
  return visibleSecrets[inputKey(fieldKey)] ?? false
}

function onInput(fieldKey: string, event: Event): void {
  const target = event.target as HTMLInputElement | HTMLTextAreaElement
  inputs[inputKey(fieldKey)] = target.value
}

function toggleSecret(fieldKey: string): void {
  const key = inputKey(fieldKey)
  visibleSecrets[key] = !visibleSecrets[key]
}

function clearInputsFor(targetId: ProviderId): void {
  for (const field of PROVIDER_META[targetId].credentialFields) {
    inputs[`${targetId}.${field.key}`] = ''
  }
}

async function onSaveKey(): Promise<void> {
  if (!props.providerId) return
  const targetId = props.providerId
  const credential: ProviderCredential = {}

  for (const field of PROVIDER_META[targetId].credentialFields) {
    credential[field.key] = inputValue(field.key).trim()
  }

  isSaving.value = true
  message.value = ''
  try {
    await store.saveCredential(targetId, credential)
    clearInputsFor(targetId)
    message.value = '凭据已加密保存，并已验证余额'
    messageTone.value = 'ok'
  } catch (error) {
    message.value = error instanceof Error ? error.message : '保存失败'
    messageTone.value = 'error'
  } finally {
    isSaving.value = false
  }
}

async function onTestConnection(): Promise<void> {
  if (!props.providerId) return
  isTesting.value = true
  message.value = ''
  messageTone.value = 'info'

  try {
    const result = await store.refreshOne(props.providerId)
    if (result.status === PROVIDER_STATUS.OK && result.balance) {
      message.value = `连接正常，可用余额 ${result.balance.available.toFixed(2)} ${formatCurrencyUnit(result.balance.currency)}`
      messageTone.value = 'ok'
      return
    }
    message.value = result.errorMessage || '查询失败'
    messageTone.value = 'error'
  } catch (error) {
    message.value = error instanceof Error ? error.message : '测试失败'
    messageTone.value = 'error'
  } finally {
    isTesting.value = false
  }
}

async function onDeleteKey(): Promise<void> {
  if (!props.providerId) return
  isSaving.value = true
  try {
    await store.removeCredential(props.providerId)
    clearInputsFor(props.providerId)
    confirmingDelete.value = false
    message.value = '已移除本地保存的凭据'
    messageTone.value = 'info'
  } finally {
    isSaving.value = false
  }
}

async function onStartLogin(): Promise<void> {
  if (!props.providerId) return
  isLoggingIn.value = true
  try {
    const result = await store.startLogin(props.providerId)
    message.value = result.message
    messageTone.value = result.ok ? 'ok' : 'error'
  } finally {
    isLoggingIn.value = false
  }
}

function applyThreshold(value: number | undefined): void {
  if (!props.providerId) return
  void store.saveSettings({ thresholds: { [props.providerId]: value } })
}

function isPresetActive(value: number | undefined): boolean {
  if (!props.providerId) return false
  const current = store.settings.thresholds[props.providerId]
  return value === undefined ? current === undefined : current === value
}

function onThresholdChange(event: Event): void {
  const input = event.target as HTMLInputElement
  const value = Number.parseFloat(input.value)
  if (!Number.isFinite(value) || value <= 0) {
    applyThreshold(undefined)
    input.value = ''
    return
  }
  applyThreshold(value)
}

watch(
  () => props.providerId,
  () => {
    message.value = ''
    confirmingDelete.value = false
  },
)
</script>
