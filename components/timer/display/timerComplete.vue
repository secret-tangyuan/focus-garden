<script setup lang="ts">
import { IconCheck as CompleteIcon } from '~~/vendor/tangyuan-ui/icons'
</script>

<template>
  <div class="timer-complete-icon">
    <CompleteIcon />
  </div>
</template>

<style lang="scss" scoped>
.timer-complete-icon svg {
  width: calc(max(20vw, 20vh)) !important;
  height: calc(max(20vw, 20vh)) !important;
}
</style>
