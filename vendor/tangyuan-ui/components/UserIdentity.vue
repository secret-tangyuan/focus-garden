<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { fallbackAvatar } from '../lib/auth'
const { t } = useI18n()

const props = withDefaults(
  defineProps<{
    avatar?: string
    name?: string
    username?: string
    size?: 'xs' | 'sm' | 'md' | 'lg'
    showName?: boolean
    showUsername?: boolean
  }>(),
  {
    avatar: '',
    name: '',
    username: '',
    size: 'sm',
    showName: true,
    showUsername: false,
  },
)

const fallback = computed(() => fallbackAvatar(props.name, props.username))
const label = computed(() => props.name || props.username || t('UserIdentity.001'))
</script>

<template>
  <span class="user-identity" :class="`user-identity--${size}`">
    <span class="user-identity__avatar" aria-hidden="true">
      <img v-if="avatar" :src="avatar" alt="" />
      <span v-else :style="{ '--hue': fallback.hue }">{{ fallback.letter }}</span>
    </span>
    <span v-if="showName || showUsername" class="user-identity__copy">
      <strong v-if="showName">{{ label }}</strong>
      <small v-if="showUsername && username">@{{ username }}</small>
    </span>
  </span>
</template>

<style scoped>
.user-identity {
  --identity-size: 28px;
  --identity-name-size: 13px;
  --identity-user-size: 10px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.user-identity--xs { --identity-size: 22px; --identity-name-size: 11px; --identity-user-size: 9px; }
.user-identity--sm { --identity-size: 28px; --identity-name-size: 13px; --identity-user-size: 10px; }
.user-identity--md { --identity-size: 40px; --identity-name-size: 14px; --identity-user-size: 11px; }
.user-identity--lg { --identity-size: 64px; --identity-name-size: 18px; --identity-user-size: 12px; }

.user-identity__avatar {
  width: var(--identity-size);
  height: var(--identity-size);
  flex: none;
  border-radius: 50%;
  overflow: hidden;
  display: grid;
  place-items: center;
  background: var(--color-primary, #bbddff);
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 28%);
}
.user-identity__avatar img {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
}
.user-identity__avatar > span {
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
  font-family: var(--font-mono, ui-monospace, monospace);
  font-size: calc(var(--identity-size) * 0.42);
  font-weight: 700;
  color: hsl(var(--hue, 210), 62%, 28%);
  background: hsl(var(--hue, 210), 78%, 84%);
}

.user-identity__copy {
  display: grid;
  min-width: 0;
  line-height: 1.15;
  text-align: left;
}
.user-identity__copy strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--identity-name-size);
  font-weight: 600;
}
.user-identity__copy small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin-top: 3px;
  font-family: var(--font-mono, ui-monospace, monospace);
  font-size: var(--identity-user-size);
  color: var(--color-muted, #6b6b76);
}
</style>
