<template>
  <div class="flex h-screen flex-col overflow-hidden bg-bg text-ink">
    <header
      class="titlebar-drag flex h-12 shrink-0 items-center justify-between gap-4 border-b border-line bg-surface pl-4"
      :class="hasTitleBarOverlay ? 'pr-[142px]' : 'pr-4'"
    >
      <div class="flex min-w-0 items-center gap-3">
        <div class="flex items-center gap-2 select-none">
          <img
            src="/logo.svg"
            alt="LLM Monitor"
            class="h-6 w-6 rounded-[6px] border border-line"
            draggable="false"
          />
          <span class="text-[13px] font-semibold tracking-tight text-ink">LLM Monitor</span>
        </div>

        <span class="h-4 w-px bg-line" aria-hidden="true" />

        <div class="titlebar-no-drag flex items-center gap-2">
          <slot name="toolbar-left" />
        </div>
      </div>

      <div class="titlebar-no-drag flex shrink-0 items-center gap-1.5">
        <slot name="toolbar-right" />
        <ThemeSwitch compact />
      </div>
    </header>

    <div class="flex min-h-0 flex-1 overflow-hidden">
      <slot />
    </div>

    <footer
      class="flex h-7 shrink-0 items-center justify-between gap-4 border-t border-line bg-surface px-4 text-[10px] text-sub"
    >
      <slot name="footer">
        <span>v{{ APP_VERSION }}</span>
      </slot>
    </footer>
  </div>
</template>

<script setup lang="ts">
import ThemeSwitch from './ThemeSwitch.vue'
import { APP_VERSION } from '../shared/version'

const hasTitleBarOverlay =
  typeof window !== 'undefined' && Boolean(window.llmMonitor?.hasTitleBarOverlay)
</script>
