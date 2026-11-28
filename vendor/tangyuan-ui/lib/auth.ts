/**
 * 统一身份客户端（auth-center）
 *
 * 主站自己不带任何令牌：会话是 HttpOnly Cookie，浏览器自动带，
 * 地址栏里永远看不到 token。跨站登录靠弹窗回传，不靠地址栏参数。
 *
 * 同源调用：主站的 nginx 把 /auth/* 与 /api/* 代理到 127.0.0.1:8080，
 * 所以这里一律用相对路径，不用写绝对域名。
 */

/** 身份中心域名（登录、注册、面板都在那边）。 */
export const AUTH_ORIGIN =
  (import.meta.env.VITE_AUTH_ORIGIN as string | undefined) || 'https://auth.secret-tangyuan.com'

export interface SessionUser {
  username: string
  display_name: string
  email: string
  avatar?: string
  role: string
}

export interface Session {
  authenticated: boolean
  user?: SessionUser
  scope?: 'tmp' | 'sso'
  sites?: string[]
  bound_host?: string
  expires_at?: number
  must_pw?: boolean
}

export interface Profile {
  username: string
  display_name: string
  email: string
  avatar: string
  role: string
}

export interface ProfilePatch {
  display_name?: string
  email?: string
  avatar?: string
}

export class AuthError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'same-origin',
    headers: { Accept: 'application/json', ...(init?.body ? { 'Content-Type': 'application/json' } : {}) },
    ...init,
  })
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
  if (!res.ok) {
    const message = String(data.error || data.detail || `HTTP ${res.status}`)
    throw new AuthError(message, res.status)
  }
  return data as T
}

/** 当前会话（未登录时返回 authenticated:false，不抛错）。 */
export async function fetchSession(): Promise<Session | null> {
  try {
    return await request<Session>('/auth/session')
  } catch {
    return null
  }
}

/** 当前用户资料（需要登录）。 */
export function fetchProfile(): Promise<{ ok: boolean; profile: Profile }> {
  return request<{ ok: boolean; profile: Profile }>('/api/profile')
}

/** 保存资料（只改自己的）。 */
export function saveProfile(patch: ProfilePatch): Promise<{ ok: boolean; profile: Profile }> {
  return request<{ ok: boolean; profile: Profile }>('/api/profile', {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })
}

/** 退出登录（清掉本机可见的会话 Cookie）。 */
export async function logout(): Promise<void> {
  await request('/auth/logout', { method: 'POST' })
}

/** 身份中心的登录页地址。 */
export function loginUrl(path = '/login'): string {
  return `${AUTH_ORIGIN}${path}`
}

/** 身份中心的某个页面地址。 */
export function authUrl(path: string): string {
  return `${AUTH_ORIGIN}${path}`
}

/**
 * 头像：没上传时用昵称首字 + 用户名散列出的色相生成一个，
 * 同一个用户每次看到的是同一个颜色。
 */
export function fallbackAvatar(name: string, username: string): { letter: string; hue: number } {
  const source = `${name || username}`
  let hash = 0
  for (let i = 0; i < source.length; i += 1) {
    hash = (hash * 31 + source.charCodeAt(i)) % 360
  }
  const letter = (name || username || '?').trim().slice(0, 1).toUpperCase()
  return { letter, hue: hash }
}

/* ---------------------------------------------------------------- 新标签页登录
 *
 * 会话过期时如果整页跳去登录，页面上的未保存内容就没了。
 * 改成打开一个独立的新标签页：登录成功后身份中心用 postMessage 回传，
 * 主站只刷新登录态，当前页面不重载。
 */

export const AUTH_MESSAGE_TYPE = 'st-auth:authenticated'

function randomNonce(): string {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

/**
 * 在新标签页打开登录页。
 * resolve(true)  = 登录成功（标签页自己关了）
 * resolve(false) = 被拦截 / 被关掉 / 超时（调用方应回退到整页跳转）
 *
 * 注意：不能用 noopener —— 登录成功后要靠 opener.postMessage 回传结果。
 */
/**
 * 在本站域内兑换跨站票据。
 *
 * 短期会话的 Cookie 是 host-only，跨站时必须由**目标站自己**兑换：
 * 在本站（同源）发这次请求，Cookie 才是 first-party 落地，
 * 页面也不用重新打开一遍。
 */
export async function redeemHandoff(url: string): Promise<void> {
  try {
    const target = new URL(url, location.origin)
    if (target.host !== location.host) return
    await fetch(target.toString(), { credentials: 'same-origin', redirect: 'manual' })
  } catch {
    /* 忽略：调用方随后刷新会话能看到真实状态 */
  }
}
export function openAuthLoginTab(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false)

  const nonce = randomNonce()
  // 发起站的身份只靠 popup_origin 声明：登录页据此决定会话种在哪个站
  const url =
    `${AUTH_ORIGIN}/login?popup=1&popup_nonce=${encodeURIComponent(nonce)}` +
    `&popup_origin=${encodeURIComponent(location.origin)}`

  // 新标签页：'_blank' 每次新开一个标签；不加 noopener，保留 opener 以便回传
  const popup = window.open(url, '_blank')
  if (!popup) return Promise.resolve(false)

  return new Promise<boolean>((resolve) => {
    let done = false
    const finish = (ok: boolean) => {
      if (done) return
      done = true
      window.removeEventListener('message', onMessage)
      clearInterval(watchClosed)
      clearTimeout(timer)
      resolve(ok)
    }
    const onMessage = async (event: MessageEvent) => {
      if (event.origin !== AUTH_ORIGIN) return
      const data = event.data as { type?: string; nonce?: string; handoff?: string } | null
      if (!data || data.type !== AUTH_MESSAGE_TYPE) return
      if (data.nonce !== nonce) return
      try {
        popup.close()
      } catch {
        /* 忽略 */
      }
      // 跨站短期会话：票据在本域兑换，Cookie first-party 落地，页面不跳转
      if (data.handoff) await redeemHandoff(data.handoff)
      finish(true)
    }
    const watchClosed = window.setInterval(() => {
      if (popup.closed) finish(false)
    }, 400)
    const timer = window.setTimeout(() => finish(false), 10 * 60 * 1000)

    window.addEventListener('message', onMessage)
  })
}

