import { ref, onMounted, onBeforeUnmount, watch } from 'vue'

export type ThemeMode = 'light' | 'dark'

const STORAGE_KEY = 'secret-tangyuan:theme'

const theme = ref<ThemeMode>('dark')

function applyToDom(mode: ThemeMode) {
  if (typeof document === 'undefined') return
  document.documentElement.setAttribute('data-theme', mode)
  // 同步浏览器地址栏 / PWA 顶栏颜色（index.html 里的 media 版本只跟系统，手动切换要这里补）
  const metas = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
  const color = mode === 'dark' ? '#0E0E12' : '#FAFAFA'
  if (metas.length === 0) {
    const m = document.createElement('meta')
    m.name = 'theme-color'
    m.content = color
    document.head.appendChild(m)
  } else {
    metas.forEach((m) => {
      m.removeAttribute('media')
      m.content = color
    })
  }
}

function effectiveStored(): ThemeMode | null {
  if (typeof localStorage === 'undefined') return null
  const v = localStorage.getItem(STORAGE_KEY)
  if (v === 'light' || v === 'dark') return v
  return null
}

function effectiveSystem(): ThemeMode {
  if (typeof window === 'undefined' || !window.matchMedia) return 'dark'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

const SITE_DEFAULT: ThemeMode = 'dark'

export function useTheme() {
  let mediaQuery: MediaQueryList | null = null
  let mediaListener: ((e: MediaQueryListEvent) => void) | null = null

  function init() {
    if (typeof window === 'undefined') return
    const stored = effectiveStored()
    const initial: ThemeMode = stored ?? SITE_DEFAULT
    theme.value = initial
    applyToDom(initial)

    mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    mediaListener = () => {
      if (effectiveStored()) return  // 用户手动设定时跟随用户
      const next: ThemeMode = mediaQuery!.matches ? 'dark' : 'light'
      theme.value = next
      applyToDom(next)
    }
    mediaQuery.addEventListener('change', mediaListener)
  }

  function setTheme(mode: ThemeMode) {
    theme.value = mode
    if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, mode)
    applyToDom(mode)
  }

  /**
   * 主题切换：使用浏览器原生 View Transitions API 做圆形 wipe 动画。
   * 圆心 = 切换按钮几何中心，由调用方从 MouseEvent 传入 clientX/clientY。
   * 不支持 startViewTransition 的浏览器降级为瞬切。
   */
  async function toggle(x?: number, y?: number) {
    const target: ThemeMode = theme.value === 'dark' ? 'light' : 'dark'

    // 无 VT API 或未提供坐标 → 直接切
    if (
      typeof document === 'undefined' ||
      typeof (document as any).startViewTransition !== 'function' ||
      typeof x !== 'number' ||
      typeof y !== 'number'
    ) {
      setTheme(target)
      return
    }

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) {
      setTheme(target)
      return
    }

    const transition = (document as any).startViewTransition(() => {
      setTheme(target)
    })

    try {
      await transition.ready
    } catch {
      return
    }

    // 半径取到最远角，保证圆扩到能覆盖整个视口
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    )

    // 两个方向都让 new 扩散：new 伪元素默认压在 old 之上，
    // 圆从按钮位置 0 → R，新主题向外铺满。
    document.documentElement.animate(
      {
        clipPath: [
          `circle(0px at ${x}px ${y}px)`,
          `circle(${endRadius}px at ${x}px ${y}px)`,
        ],
      },
      {
        duration: 950,
        easing: 'cubic-bezier(.45, 0, .2, 1)',
        pseudoElement: '::view-transition-new(root)',
      },
    )
  }

  onMounted(init)

  onBeforeUnmount(() => {
    if (mediaQuery && mediaListener) {
      mediaQuery.removeEventListener('change', mediaListener)
      mediaQuery = null
      mediaListener = null
    }
  })

  watch(theme, (v) => applyToDom(v))

  return { theme, setTheme, toggle }
}
