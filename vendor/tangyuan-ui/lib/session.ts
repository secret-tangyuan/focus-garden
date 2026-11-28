import { ref } from 'vue'
import { fetchSession, type Session } from './auth'

/**
 * 全站共享的会话状态。
 *
 * 主站有多个地方要问「这个人登录了吗」（右上角用户菜单、手账里的点灯提示…）。
 * 每个组件各拉一次 /auth/session 会白白多几个往返，
 * 所以这里做一份 single-flight 的缓存，谁先要谁拉，其它人等同一个 Promise。
 */
const session = ref<Session | null>(null)
let inflight: Promise<Session | null> | null = null

export function useSessionState() {
  return session
}

let lastFetch = 0

/**
 * 页面重新可见 / 从 bfcache 恢复时，把会话重拉一次。
 *
 * 这条很关键：从登录页跳回来时，浏览器可能直接用 bfcache 恢复旧页面，
 * 组件的 onMounted 不会再跑，于是「已登录」这个状态会停留在没登录时的样子
 * （提示不变、灯也不亮）。pageshow 与 focus 能兜住这种恢复。
 */
function watchVisibility() {
  if (typeof window === 'undefined') return
  // 强制重拉：页面重新可见、或从 bfcache 恢复时用。
  // 这两个时机都必须立刻反映登录/退登，��能加延迟。
  const force = () => {
    lastFetch = Date.now()
    void loadSession(true)
  }
  // 焦点事件很频繁（切窗口、点别的程序），加个最短间隔防抖。
  const refresh = () => {
    const now = Date.now()
    if (now - lastFetch < 3_000) return
    force()
  }
  window.addEventListener('pageshow', (event) => {
    if ((event as PageTransitionEvent).persisted) force()
  })
  window.addEventListener('focus', refresh)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') force()
  })
}

/** 取会话；force=true 时强制重新拉取（登录、退出后调用）。 */
export function loadSession(force = false): Promise<Session | null> {
  if (!force && session.value) return Promise.resolve(session.value)
  if (!inflight) {
    lastFetch = Date.now()
    inflight = fetchSession()
      .then((data) => {
        session.value = data
        return data
      })
      .finally(() => {
        inflight = null
      })
  }
  return inflight
}

watchVisibility()
