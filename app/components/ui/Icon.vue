<script setup lang="ts">
// Inline Lucide icon (see utils/icons.ts). Decorative unless it has a label.
const props = withDefaults(defineProps<{ name: IconName, size?: number | string, label?: string }>(), { size: 20 })
const body = computed(() => ICONS[props.name] ?? '')
</script>

<template>
  <svg
    class="icon"
    viewBox="0 0 24 24"
    :width="size"
    :height="size"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="label ? undefined : 'true'"
    v-html="body"
  />
</template>

<style scoped>
.icon { flex: none; display: inline-block; vertical-align: middle; }
</style>
