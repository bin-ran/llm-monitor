import {
  defineConfig,
  presetAttributify,
  presetIcons,
  presetWind4,
  transformerDirectives,
} from 'unocss'

export default defineConfig({
  shortcuts: [
    [
      'btn',
      'inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 text-[12px] font-medium cursor-pointer bg-primary text-on-primary transition hover:bg-primary-hover disabled:cursor-default disabled:opacity-45',
    ],
    [
      'btn-secondary',
      'inline-flex items-center justify-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-[12px] font-medium text-ink transition hover:border-line-strong hover:bg-sec disabled:cursor-default disabled:opacity-45',
    ],
    [
      'icon-btn',
      'inline-flex items-center justify-center rounded-md p-1.5 text-sub cursor-pointer select-none transition hover:bg-sec hover:text-ink disabled:cursor-default disabled:opacity-40',
    ],
    [
      'surface-card',
      'rounded-xl border border-line bg-surface shadow-[var(--color-shadow)]',
    ],
    [
      'field-input',
      'w-full rounded-lg border border-line bg-sec px-3 py-2 text-[12px] text-ink outline-none transition placeholder:text-mute focus:border-primary focus:bg-surface',
    ],
  ],
  // 字体通过 @fontsource 本地引入（src/main.ts），不使用 CDN，保证 CSP 可锁死为 'self'
  theme: {
    font: {
      sans: "'Inter', 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei UI', ui-sans-serif, system-ui, sans-serif",
      mono: "'JetBrains Mono', 'Noto Sans SC', ui-monospace, monospace",
    },
    colors: {
      bg: 'var(--color-background)',
      surface: 'var(--color-surface)',
      sec: 'var(--color-surface-secondary)',
      tertiary: 'var(--color-surface-tertiary)',
      ink: 'var(--color-text-primary)',
      sub: 'var(--color-text-secondary)',
      mute: 'var(--color-text-muted)',
      line: 'var(--color-border)',
      'line-strong': 'var(--color-border-strong)',
      primary: 'var(--color-primary)',
      'primary-hover': 'var(--color-primary-hover)',
      'on-primary': 'var(--color-primary-foreground)',
      'primary-soft': 'var(--color-primary-soft)',
      cyan: 'var(--color-cyan)',
      accent: 'var(--color-accent)',
      success: 'var(--color-success)',
      'success-soft': 'var(--color-success-soft)',
      warning: 'var(--color-warning)',
      'warning-soft': 'var(--color-warning-soft)',
      error: 'var(--color-error)',
      'error-soft': 'var(--color-error-soft)',
      info: 'var(--color-info)',
    },
  },
  presets: [
    presetWind4(),
    presetAttributify(),
    presetIcons({
      scale: 1.15,
      warn: true,
    }),
  ],
  transformers: [transformerDirectives()],
})
