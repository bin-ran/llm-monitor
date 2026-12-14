<template>
  <button
    v-if="compact"
    type="button"
    class="icon-btn h-7 w-7"
    :title="theme.isDark ? '切换为浅色主题' : '切换为深色主题'"
    :aria-label="theme.isDark ? '切换为浅色主题' : '切换为深色主题'"
    @click="theme.toggle()"
  >
    <span v-if="theme.isDark" class="i-carbon-sun text-[15px]" />
    <span v-else class="i-carbon-moon text-[15px]" />
  </button>

  <div v-else class="inline-flex items-center rounded-lg border border-line bg-sec p-0.5">
    <button
      v-for="option in THEME_OPTIONS"
      :key="option.mode"
      type="button"
      class="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1 text-[12px] font-medium transition"
      :class="
        option.mode === theme.mode
          ? 'bg-surface text-ink shadow-[var(--color-shadow)]'
          : 'text-sub hover:text-ink'
      "
      @click="onSelect(option.mode)"
    >
      <span :class="option.icon" class="text-[13px]" />
      <span>{{ option.label }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { useThemeStore, THEME_MODE, type ThemeMode } from '../stores/theme'

interface Props {
  compact?: boolean
}

withDefaults(defineProps<Props>(), {
  compact: false,
})

const THEME_OPTIONS: { mode: ThemeMode; label: string; icon: string }[] = [
  { mode: THEME_MODE.DARK, label: '深海暗色', icon: 'i-carbon-moon' },
  { mode: THEME_MODE.LIGHT, label: '清晨浅色', icon: 'i-carbon-sun' },
]

const theme = useThemeStore()

function onSelect(mode: ThemeMode): void {
  theme.setMode(mode)
}
</script>
