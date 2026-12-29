<script setup lang="ts">
const props = defineProps<{ colors: (string | null | undefined)[] }>()
// Unknown colours (filament typed by hand) are skipped; repeated ones shown once
const shown = computed(() => [...new Set(props.colors.filter((c): c is string => !!c))])
</script>

<template>
  <span v-if="shown.length" class="swatches" :aria-label="`${shown.length} color${shown.length > 1 ? 'es' : ''}`">
    <span v-for="c in shown" :key="c" class="swatch" :style="{ background: c }" />
  </span>
</template>

<style scoped>
.swatches { display: inline-flex; gap: 2px; }
.swatch { width: 0.8rem; height: 0.8rem; box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.18); }
</style>
