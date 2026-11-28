<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useTheme } from '../composables/useTheme'
import { IconMoon, IconSun } from '../icons'
const { t } = useI18n()

const { theme, toggle } = useTheme()

/**
 * 滑块行程自动计算：轨道内宽 − 两侧内边距 − 滑块宽度。
 * 之前写死 32px，一旦边框/内边距/尺寸变了滑块就会歪出去。
 */
const root = ref<HTMLElement | null>(null)
const travel = ref('0px')
let ro: ResizeObserver | null = null

function measure() {
  const el = root.value
  if (!el) return
  const thumb = el.querySelector<HTMLElement>('.theme-toggle__thumb')
  if (!thumb) return
  const pad = parseFloat(getComputedStyle(el).paddingLeft) || 0
  const inner = el.clientWidth - pad * 2
  travel.value = Math.max(0, Math.round((inner - thumb.offsetWidth) * 100) / 100) + 'px'
}

onMounted(() => {
  measure()
  ro = new ResizeObserver(measure)
  if (root.value) ro.observe(root.value)
})
onBeforeUnmount(() => { ro?.disconnect(); ro = null })

function onClick(e: MouseEvent) {
                  
  const btn = e.currentTarget as HTMLElement
  const rect = btn.getBoundingClientRect()
  const x = rect.left + rect.width / 2
  const y = rect.top + rect.height / 2
  toggle(x, y)
}
</script>

<template>
  <button
    ref="root"
    class="theme-toggle"
    type="button"
    :style="{ '--travel': travel }"
    role="switch"
    data-no-flip
    :aria-checked="theme === 'dark'"
    :aria-label="t('ThemeToggle.001')"
    @click="onClick"
  >
    <span class="theme-toggle__thumb" aria-hidden="true" />
    <span class="theme-toggle__icon theme-toggle__icon--sun" aria-hidden="true">
      <IconSun :size="14" />
    </span>
    <span class="theme-toggle__icon theme-toggle__icon--moon" aria-hidden="true">
      <IconMoon :size="14" />
    </span>
  </button>
</template>

<style scoped>
/* 尺寸：胶囊 64×32，内边距 3 → 滑块可滑动行程 = 64 − 3×2 − 26 = 32 */
.theme-toggle {
  --btn-h: 32px;
  --btn-px: 3px;
  --track-w: 64px;
  --track-h: 32px;
  --pad: 3px;
  --thumb: 26px;

  /* 位置交给 App.vue 里的 .top-right（主题开关在身份区左边） */
  position: relative;
  flex: 0 0 auto;
  width: var(--track-w);
  height: var(--track-h);
  padding: var(--pad);
  box-sizing: border-box;
  /* 实心表面 + 细描边：不透明底色，靠描边和选中态区分层级 */
  border: 1px solid var(--color-line, #d9d9de);
  border-radius: 999px;
  background: var(--color-surface, #ffffff);
  overflow: hidden;
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  color: var(--color-muted, #6b6b76);
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  user-select: none;
  transition:
    color var(--dur-fast, .15s) var(--ease, cubic-bezier(.2, 0, 0, 1)),
    border-color var(--dur-fast, .15s) var(--ease, cubic-bezier(.2, 0, 0, 1)),
    background var(--dur-fast, .15s) var(--ease, cubic-bezier(.2, 0, 0, 1));
}

/* 滑块：跟着当前状态左右滑 */
.theme-toggle__thumb {
  position: absolute;
  top: 50%;
  left: var(--pad);
  width: var(--thumb);
  height: var(--thumb);
  border-radius: 50%;
  background: var(--color-bg, #f7fafc);
  border: 1px solid var(--color-line, #d9d9de);
  box-shadow: none;
  transform: translateY(-50%);
  transition: transform var(--dur-base, .3s) var(--ease, cubic-bezier(.2, 0, 0, 1));
  z-index: 1;
}

.theme-toggle[aria-checked="true"] .theme-toggle__thumb {
  transform: translate(var(--travel), -50%);
}

.theme-toggle__icon {
  /* 图标绝对定位到滑块的两个槽位：跟着滑块走，不会因为描边/内边距算出偏差 */
  position: absolute;
  top: 50%;
  z-index: 2;
  width: var(--thumb);
  height: var(--thumb);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transform: translateY(-50%);
  opacity: .5;
  transition:
    color var(--dur-base, .3s) var(--ease, cubic-bezier(.2, 0, 0, 1)),
    opacity var(--dur-base, .3s) var(--ease, cubic-bezier(.2, 0, 0, 1));
}

/* 当前侧高亮，另一侧压暗 */
.theme-toggle__icon--sun { left: var(--pad); }
.theme-toggle__icon--moon { right: var(--pad); }

.theme-toggle[aria-checked="false"] .theme-toggle__icon--sun,
.theme-toggle[aria-checked="true"] .theme-toggle__icon--moon {
  color: var(--color-ink, #1b1b20);
  opacity: 1;
}

.theme-toggle:hover {
  color: var(--color-ink-2, #45454f);
}

.theme-toggle:focus-visible { outline: 2px solid var(--color-primary, #bbddff); outline-offset: 2px; }

/* 暗色下滑块要比轨道亮一点才看得出来 */
:root[data-theme="dark"] .theme-toggle__thumb {
  background: color-mix(in srgb, var(--color-surface, #ffffff) 70%, #ffffff 30%);
  border-color: rgb(255 255 255 / 22%);
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) .theme-toggle__thumb {
    background: color-mix(in srgb, var(--color-surface, #ffffff) 70%, #ffffff 30%);
    border-color: rgb(255 255 255 / 22%);
  }
}


</style>
