<script setup lang="ts">
   
         
  
                                     
                                           
                           
  
                                          
   
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  AuthError,
  authUrl,
  fetchProfile,
  loginUrl,
  logout as authLogout,
  openAuthLoginTab,
  type Profile,
  type Session,
} from '../lib/auth'
import UserIdentity from './UserIdentity.vue'
import { isHidden } from '../lib/hidden'
import { IconUser } from '../icons'
import { loadSession, useSessionState } from '../lib/session'
const { t } = useI18n()

const session = useSessionState()
const profile = ref<Profile | null>(null)
const open = ref(false)
const busy = ref(false)

const root = ref<HTMLElement | null>(null)

const loggedIn = computed(() => Boolean(session.value?.authenticated))
const name = computed(() => profile.value?.display_name || session.value?.user?.display_name || '')
const username = computed(() => profile.value?.username || session.value?.user?.username || '')
const role = computed(() => profile.value?.role || session.value?.user?.role || 'user')
const isAdmin = computed(() => role.value === 'admin')
const avatarSrc = computed(() => profile.value?.avatar || session.value?.user?.avatar || '')

const roleLabel = computed(() => (isAdmin.value ? t('UserMenu.007') : t('UserMenu.008')))

function onDocumentClick(event: MouseEvent) {
  if (!open.value) return
  const target = event.target as Node
  if (root.value && !root.value.contains(target)) open.value = false
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && open.value) open.value = false
}

/** 用当前会话刷新身份显示（登录后、退出后共用）。 */
function fillProfile() {
  const user = session.value?.user
  if (!session.value?.authenticated || !user) {
    profile.value = null
    return
  }
  profile.value = {
    username: user.username,
    display_name: user.display_name,
    email: user.email,
    avatar: user.avatar || '',
    role: user.role,
  }
}

onMounted(async () => {
  document.addEventListener('click', onDocumentClick)
  document.addEventListener('keydown', onKeydown)
  await loadSession()
  fillProfile()
})

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onKeydown)
})

async function loadProfile() {
  try {
    const res = await fetchProfile()
    profile.value = res.profile
  } catch (err) {
    if (err instanceof AuthError && err.status === 401) session.value = { authenticated: false }
  }
}

function toggle() {
  open.value = !open.value
}

/**
 * 登录走弹窗：整页跳转会丢掉页面上没保存的内容，
 * 弹窗登录完只刷新登录态，当前页面不重载。
 */
async function goLogin() {
  const ok = await openAuthLoginTab()
  if (!ok) {
    // 弹窗被拦截或被关掉：退回原来的整页跳转
    location.assign(loginUrl('/login'))
    return
  }
  await loadSession(true)
  fillProfile()
}

function goAuth(path: string) {
  location.assign(authUrl(path))
}

async function signOut() {
  busy.value = true
  try {
    await authLogout()
    await loadSession(true)
  } catch {
                     
  }
  session.value = { authenticated: false }
  profile.value = null
  open.value = false
  busy.value = false
}
</script>

<template>
  <div ref="root" class="user-menu">
                       
    <button v-if="!loggedIn && !isHidden('UserMenu.002')" class="user-menu__login" type="button" @click="goLogin">
      <span class="user-menu__login-icon" aria-hidden="true">
        <IconUser :size="15" />

      </span>{{ t('UserMenu.002') }}</button>

                        
    <template v-else>
      <button
        class="user-menu__chip"
        type="button"
        :aria-expanded="open"
        aria-haspopup="dialog"
        @click="toggle"
      >
        <UserIdentity
          :avatar="avatarSrc"
          :name="name"
          :username="username"
          size="sm"
        />
      </button>

      <transition name="user-menu-pop">
        <section v-if="open" class="user-panel" role="dialog" :aria-label="t('UserMenu.001')">
          <header class="user-panel__head">
            <UserIdentity
              :avatar="avatarSrc"
              :name="name"
              :username="username"
              size="md"
              show-username
            />
            <span class="user-panel__role">{{ roleLabel }}</span>
          </header>

          <div class="user-panel__body">
            <p v-if="!isHidden('UserMenu.003')" class="user-panel__hint">{{ t('UserMenu.003') }}</p>
            <button v-if="!isHidden('UserMenu.004')" class="user-primary" type="button" @click="goAuth('/profile')">{{ t('UserMenu.004') }}</button>
          </div>

          <footer class="user-panel__foot">
            <button v-if="isAdmin && !isHidden('UserMenu.005')" class="user-link" type="button" @click="goAuth('/admin')">{{ t('UserMenu.005') }}</button>
            <button v-if="!isHidden('UserMenu.006')" class="user-link user-link--muted" type="button" @click="signOut">{{ t('UserMenu.006') }}</button>
          </footer>
        </section>
      </transition>
    </template>
  </div>
</template>

<style scoped>
.user-menu {
  position: relative;
  display: inline-flex;
  align-items: center;
}

/* ---------- 未登录：登录胶囊 ---------- */
.user-menu__login {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 34px;
  padding: 0 14px 0 11px;
  /* 实心表面 + 细描边：不透明底色，靠描边和选中态区分层级 */
  background-color: var(--color-surface, #ffffff);
  border: 1px solid var(--color-line, #d9d9de);
  border-radius: 999px;
  box-shadow: none;
  font-family: var(--font-mono, ui-monospace, monospace);
  font-size: 12px;
  letter-spacing: .04em;
  color: var(--color-ink-2, #45454f);
  transition: transform var(--dur-base, .3s) var(--ease, cubic-bezier(.2, 0, 0, 1)), color var(--dur-fast, .15s) var(--ease, cubic-bezier(.2, 0, 0, 1));
}
.user-menu__login:hover { transform: translateY(-1px); color: var(--color-ink, #1b1b20); }
.user-menu__login:active { transform: translateY(0); }
.user-menu__login-icon { display: inline-flex; opacity: .8; }

/* ---------- 已登录：头像 + 昵称 ---------- */
.user-menu__chip {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  height: 38px;
  padding: 0 16px 0 5px;
  background-color: var(--color-surface, #ffffff);
  border: 1px solid var(--color-line, #d9d9de);
  border-radius: 999px;
  box-shadow: none;
  color: var(--color-ink-2, #45454f);
  transition: transform var(--dur-base, .3s) var(--ease, cubic-bezier(.2, 0, 0, 1)), color var(--dur-fast, .15s) var(--ease, cubic-bezier(.2, 0, 0, 1));
}
.user-menu__chip:hover { transform: translateY(-1px); color: var(--color-ink, #1b1b20); }
.user-menu__chip:active { transform: translateY(0); }

/* ---------- 面板 ---------- */
.user-panel {
  position: absolute;
  top: calc(100% + 10px);
  right: 0;
  width: 300px;
  max-width: calc(100vw - 32px);
  padding: 14px;
  border-radius: 18px;
  display: grid;
  gap: 12px;
  color: var(--color-ink, #1b1b20);
  background: var(--color-surface, #ffffff);
  border: 1px solid var(--color-line, #d9d9de);
  box-shadow: none;
  z-index: 50;
}

.user-panel__head {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
}
.user-panel__role {
  font-family: var(--font-mono, ui-monospace, monospace);
  font-size: 10px;
  letter-spacing: .06em;
  padding: 3px 8px;
  border-radius: 999px;
  color: var(--color-ink-2, #45454f);
  background: color-mix(in srgb, var(--color-primary, #bbddff) 55%, transparent);
}

.user-panel__body { display: grid; gap: 9px; }
.user-panel__hint {
  margin: 0 0 2px;
  font-size: 12px;
  line-height: 1.55;
  color: var(--color-muted, #6b6b76);
}

.user-link {
  font-family: var(--font-mono, ui-monospace, monospace);
  font-size: 11.5px;
  letter-spacing: .04em;
  color: var(--color-ink-2, #45454f);
  text-decoration: underline;
  text-underline-offset: 3px;
  text-decoration-color: color-mix(in srgb, currentColor 35%, transparent);
  transition: color var(--dur-fast, .15s) var(--ease, cubic-bezier(.2, 0, 0, 1));
}
.user-link:hover { color: var(--color-ink, #1b1b20); }
.user-link--muted { color: var(--color-muted, #6b6b76); }

.user-primary {
  height: 34px;
  border-radius: 9px;
  font-size: 13px;
  font-weight: 600;
  color: var(--color-on-primary);
  background: var(--color-primary, #bbddff);
  transition: filter var(--dur-fast, .15s) var(--ease, cubic-bezier(.2, 0, 0, 1)), opacity var(--dur-fast, .15s) var(--ease, cubic-bezier(.2, 0, 0, 1));
}
.user-primary:hover { filter: brightness(1.04); }
.user-primary:disabled { opacity: .6; cursor: default; }

.user-panel__foot {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  padding-top: 10px;
  border-top: 1px solid var(--color-line, #d9d9de);
}

/* 面板出场：轻微上浮 + 淡入 */
.user-menu-pop-enter-active { transition: opacity var(--dur-base, .3s) var(--ease, cubic-bezier(.2, 0, 0, 1)), transform var(--dur-base, .3s) var(--ease, cubic-bezier(.2, 0, 0, 1)); }
.user-menu-pop-leave-active { transition: opacity var(--dur-fast, .15s) var(--ease, cubic-bezier(.2, 0, 0, 1)), transform var(--dur-fast, .15s) var(--ease, cubic-bezier(.2, 0, 0, 1)); }
.user-menu-pop-enter-from,
.user-menu-pop-leave-to { opacity: 0; transform: translateY(-6px) scale(.98); }
</style>



