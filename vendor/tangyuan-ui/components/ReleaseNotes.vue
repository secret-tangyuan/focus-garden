<script setup lang="ts">
/**
 * 更新公告：登录栏旁边的入口，展开后按版本看每个版本改了什么。
 *
 * 数据来自身份中心的公开接口 /api/releases（同源反代，不硬编码域名）。
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { IconSpeakerphone } from '../icons'

interface Release {
  id: number
  version: string
  released_at: number
  notes: string[]
}

const releases = ref<Release[]>([])
const open = ref(false)
const root = ref<HTMLElement | null>(null)
const unread = ref(false)
/** 点击打开后不因鼠标移开而关闭（触屏、键盘用户靠它） */
const pinned = ref(false)

const latest = computed(() => (releases.value.length ? releases.value[0] : null))

const seenKey = 'rel.seen'

function readSeen(): number {
  try {
    return Number(localStorage.getItem(seenKey) || 0)
  } catch {
    return 0
  }
}

function writeSeen(id: number) {
  try {
    localStorage.setItem(seenKey, String(id))
  } catch {
    /* 隐私模式下写不进去也不影响阅读 */
  }
}

async function load() {
  try {
    const res = await fetch('/api/releases', {
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    })
    if (!res.ok) return
    const data = (await res.json()) as { releases?: Release[] }
    releases.value = data.releases || []
    if (latest.value) unread.value = latest.value.id > readSeen()
  } catch {
    /* 拿不到就不显示按钮，不打扰页面 */
  }
}

function toggle() {
  // 已经锁定打开时再点一下才收起；只是悬停展开的话，点一下是「锁定」
  if (pinned.value) {
    closeAll()
    return
  }
  pinned.value = true
  open.value = true
  if (latest.value) {
    unread.value = false
    writeSeen(latest.value.id)
  }
}

/** 悬停即开；移开即关（除非是点开的）。 */
let closeTimer: number | undefined

function onEnter() {
  if (closeTimer) {
    window.clearTimeout(closeTimer)
    closeTimer = undefined
  }
  if (pinned.value) return
  open.value = true
}

function onLeave() {
  if (pinned.value) return
  // 延迟关闭：斜着移向面板时会短暂离开组件，直接关会把面板闪没
  if (closeTimer) window.clearTimeout(closeTimer)
  closeTimer = window.setTimeout(() => {
    closeTimer = undefined
    open.value = false
  }, 180)
}

/** 焦点移到组件外面才收；移到面板或桥上不算。 */
function onFocusOut(event: FocusEvent) {
  if (pinned.value) return
  const next = event.relatedTarget as Node | null
  if (next && root.value && root.value.contains(next)) return
  open.value = false
}

function closeAll() {
  pinned.value = false
  open.value = false
}

function fmt(ts: number): string {
  if (!ts) return ''
  const d = new Date(ts * 1000)
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
}

function onDocClick(event: MouseEvent) {
  if (!open.value) return
  if (root.value && !root.value.contains(event.target as Node)) closeAll()
}

function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape') closeAll()
}

onMounted(() => {
  void load()
  document.addEventListener('click', onDocClick)
  document.addEventListener('keydown', onKey)
})

onBeforeUnmount(() => {
  if (closeTimer) window.clearTimeout(closeTimer)
  document.removeEventListener('click', onDocClick)
  document.removeEventListener('keydown', onKey)
})
</script>

<template>
  <div
    v-if="latest"
    ref="root"
    class="rel"
    @mouseenter="onEnter"
    @mouseleave="onLeave"
    @focusin="onEnter"
    @focusout="onFocusOut"
  >
    <button
      class="rel__btn"
      type="button"
      :aria-expanded="open"
      aria-label="更新公告"
      @click.stop="toggle"
    >
      <IconSpeakerphone class="rel__icon" :size="16" />
      <span v-if="unread" class="rel__dot" aria-hidden="true"></span>
    </button>

    <div v-if="open" class="rel__panel" role="dialog" aria-label="更新公告">
      <header class="rel__head">
        <strong>更新公告</strong>
        <button class="rel__close" type="button" aria-label="关闭" @click="open = false">×</button>
      </header>
      <div class="rel__body">
        <article v-for="r in releases" :key="r.id" class="rel__item">
          <div class="rel__item-head">
            <strong>{{ r.version }}</strong>
            <span>{{ fmt(r.released_at) }}</span>
          </div>
          <ul v-if="r.notes.length" class="rel__notes">
            <li v-for="(n, i) in r.notes" :key="i">{{ n }}</li>
          </ul>
          <p v-else class="rel__none">（没有写更新内容）</p>
        </article>
      </div>
    </div>
  </div>
</template>

<style scoped>
.rel { position: relative; display: inline-flex; }
.rel__btn {
  --btn-h: 30px;
  height: 30px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 12px;
  border: 1px solid var(--color-line, #d9d9de);
  border-radius: 999px;
  background: var(--color-surface, #ffffff);
  color: var(--color-muted, #6b6b76);
  font: inherit;
  font-family: var(--font-body, system-ui, sans-serif);
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  user-select: none;
  font-size: 12px;
  letter-spacing: .02em;
  cursor: pointer;
  transition: color var(--dur-fast, .15s) var(--ease, cubic-bezier(.2, 0, 0, 1)), border-color var(--dur-fast, .15s) var(--ease, cubic-bezier(.2, 0, 0, 1)),
    background-color var(--dur-fast, .15s) var(--ease, cubic-bezier(.2, 0, 0, 1));
}
.rel__btn:hover { color: var(--color-ink, #1b1b20); border-color: var(--color-ink, #1b1b20); }
.rel__btn:focus-visible { outline: 2px solid var(--color-primary, #bbddff); outline-offset: 2px; }
.rel__icon { flex: none; }
.rel__dot {
  position: absolute;
  top: 5px;
  right: 6px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--color-primary, #bbddff);
  box-shadow: 0 0 0 2px var(--color-surface, #ffffff);
}

.rel__panel {
  position: absolute;
  top: calc(100% + 10px);
  right: 0;
  z-index: 60;
  width: min(340px, calc(100vw - 32px));
  max-height: min(60vh, 460px);
  display: grid;
  grid-template-rows: auto 1fr;
  border: 1px solid var(--color-line, #d9d9de);
  border-radius: 14px;
  background: var(--color-surface, #ffffff);
  box-shadow: 0 18px 40px rgba(28, 74, 118, .18);
  overflow: hidden;
  transform-origin: top right;
  animation: rel-in .18s var(--ease, cubic-bezier(.2, 0, 0, 1));
}
@keyframes rel-in {
  from { opacity: 0; transform: scale(.94) translateY(-6px); }
  to { opacity: 1; transform: none; }
}
.rel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--color-line, #d9d9de);
  font-size: 12.5px;
}
.rel__close {
  width: 22px;
  height: 22px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--color-muted, #6b6b76);
  font-size: 16px;
  line-height: 1;
  cursor: pointer;
}
.rel__close:hover { background: var(--color-bg, #f7fafc); color: var(--color-ink, #1b1b20); }
.rel__body { overflow-y: auto; padding: 4px 14px 12px; }
.rel__item { padding: 10px 0; }
.rel__item + .rel__item { border-top: 1px dashed var(--color-line, #d9d9de); }
.rel__item-head { display: flex; align-items: baseline; gap: 8px; }
.rel__item-head strong { font-size: 12.5px; color: var(--color-ink, #1b1b20); }
.rel__item-head span { font-size: 11px; color: var(--color-muted, #6b6b76); }
.rel__notes { margin: 6px 0 0; padding-left: 16px; font-size: 12px; color: var(--color-muted, #6b6b76); display: grid; gap: 3px; }
.rel__none { margin: 6px 0 0; font-size: 11.5px; color: var(--color-muted, #6b6b76); }
</style>