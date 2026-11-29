<script setup lang="ts">
import { IconMaximize, IconLeaf, IconCheck, IconSquare, IconSettings, IconLogin, IconUserCircle } from '~~/vendor/tangyuan-ui/icons'
import { TimerState, useSchedule } from '~~/stores/schedule'
import { useFocusMode } from '~~/stores/focusMode'
import { useSettings } from '~~/stores/settings'
import { useHistory } from '~~/stores/history'
import { useAuth } from '~~/stores/auth'
import QuickPresets from '~/components/focus/quickPresets.vue'
import ReleaseNotes from '~~/vendor/tangyuan-ui/components/ReleaseNotes.vue'

const focusMode = useFocusMode()
const scheduleStore = useSchedule()
const settingsStore = useSettings()
const history = useHistory()
const auth = useAuth()

const { requestAccess } = usePanelAccess()

const visible = computed(() => !focusMode.entered)

const start = () => {
  focusMode.entered = true
  history.recordLogin()
  scheduleStore.timerState = TimerState.RUNNING
  if (scheduleStore.currentSectionType === 'work') {
    focusMode.enterImmersive()
  }

  if (settingsStore.focus.fullscreen) {
    focusMode.requestFullscreen()
  }
}

const skip = () => {
  focusMode.entered = true
  history.recordLogin()
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="visible"
      class="fixed inset-0 z-[95] flex flex-col items-center justify-center gap-6 px-6 text-center"
      style="background-color: rgba(247, 250, 252, 0.97)"
    >
      <!-- 右上角：设置与登录，一进来就能点 -->
      <div class="gate-corner absolute right-5 top-5 flex items-center gap-2">
        <button
          class="flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-2 text-xs font-bold text-slate-500 shadow-sm transition hover:bg-white hover:text-slate-800"
          :aria-label="$t('appbar.settings')"
          @click="requestAccess('settings', $event.currentTarget.getBoundingClientRect())"
        >
          <IconSettings :size="16" />
          <span class="gate-corner__label">{{ $t('appbar.settings') }}</span>
        </button>
        <button
          v-if="auth.identityReady"
          class="flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-2 text-xs font-bold text-slate-500 shadow-sm transition hover:bg-white hover:text-slate-800"
          :aria-label="$t('appbar.login')"
          @click="requestAccess('login', $event.currentTarget.getBoundingClientRect())"
        >
          <IconUserCircle v-if="auth.authenticated" :size="16" />
          <IconLogin v-else :size="16" />
          <span class="gate-corner__label">{{ auth.authenticated ? $t('login.accountTitle') : (auth.expired ? $t('login.again') : $t('appbar.login')) }}</span>
        </button>
        <ReleaseNotes />
      </div>

      <img
        src="/tangyuan.svg"
        width="72"
        height="72"
        class="h-[72px] w-[72px]"
        alt="秘密小汤圆"
      >

      <div>
        <h1 class="text-3xl font-bold text-slate-800">{{ $t('focus.gate.title') }}</h1>
        <p class="mt-2 max-w-md text-sm leading-relaxed text-slate-500">{{ $t('focus.gate.subtitle') }}</p>
      </div>

      <QuickPresets />

      <button
        class="flex items-center gap-2 rounded-full bg-brand-strong px-8 py-4 text-lg font-bold text-white shadow-lg transition hover:brightness-110"
        @click="start"
      >
        <IconMaximize v-if="settingsStore.focus.fullscreen" :size="24" />
        <IconLeaf v-else :size="24" />
        {{ settingsStore.focus.fullscreen ? $t('focus.gate.start') : $t('focus.gate.startPlain') }}
      </button>

      <div class="flex flex-col items-center gap-2">
        <button
          class="flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold transition"
          :class="settingsStore.focus.fullscreen ? 'bg-brand/25 text-brand-strong' : 'text-slate-400 hover:text-slate-600'"
          @click="settingsStore.focus.fullscreen = !settingsStore.focus.fullscreen"
        >
          <IconCheck v-if="settingsStore.focus.fullscreen" :size="16" />
          <IconSquare v-else :size="16" />
          {{ $t('focus.gate.forceFullscreen') }}
        </button>

        <button
          v-if="settingsStore.focus.fullscreen"
          class="flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold transition"
          :class="settingsStore.focus.pauseOnExit ? 'bg-brand/25 text-brand-strong' : 'text-slate-400 hover:text-slate-600'"
          @click="settingsStore.focus.pauseOnExit = !settingsStore.focus.pauseOnExit"
        >
          <IconCheck v-if="settingsStore.focus.pauseOnExit" :size="16" />
          <IconSquare v-else :size="16" />
          {{ $t('focus.gate.pauseOnExit') }}
        </button>
      </div>

      <button class="text-xs text-slate-400 underline-offset-4 transition hover:text-slate-600 hover:underline" @click="skip">
        {{ $t('focus.gate.skip') }}
      </button>
    </div>
  </Teleport>
</template>

<style scoped>
/* 窄屏：右上角按钮组只留图标，避免和顶部中间的计时胶囊撞在一起 */
@media (max-width: 520px) {
  .gate-corner { right: 10px; top: 10px; gap: 6px; }
  .gate-corner__label { display: none; }
  .gate-corner :deep(button) { padding: 8px; }
}
</style>
