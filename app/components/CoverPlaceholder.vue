<script setup lang="ts">
// Stands in for a missing or broken picture: a print bed of dots with a cube on it.
withDefaults(defineProps<{ size?: 'sm' | 'md' | 'lg', label?: string }>(), { size: 'md' })
</script>

<template>
  <div class="placeholder" :class="size" aria-hidden="true">
    <svg viewBox="0 0 64 64" class="cube">
      <path d="M32 8 54 20v24L32 56 10 44V20Z" class="face back" />
      <path d="M32 8 54 20 32 32 10 20Z" class="face top" />
      <path d="M32 32v24L10 44V20Z" class="face left" />
      <path d="M32 8 54 20v24L32 56 10 44V20Zm0 24 22-12M32 32 10 20m22 12v24" class="edges" />
    </svg>
    <span v-if="label" class="label">{{ label }}</span>
  </div>
</template>

<style scoped>
.placeholder {
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 0.5rem;
  width: 100%;
  height: 100%;
  background-color: var(--surface-2);
  background-image: radial-gradient(color-mix(in srgb, var(--border-strong) 55%, transparent) 1px, transparent 1.4px);
  background-size: 12px 12px;
  color: var(--accent);
}
.cube { width: 34%; max-width: 6rem; min-width: 1.75rem; height: auto; }
.sm .cube { width: 55%; }
.lg .cube { width: 22%; }
.face { stroke: none; }
.top { fill: color-mix(in srgb, currentColor 22%, var(--surface)); }
.left { fill: color-mix(in srgb, currentColor 34%, var(--surface)); }
.back { fill: color-mix(in srgb, currentColor 12%, var(--surface)); }
.edges { fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linejoin: round; stroke-linecap: round; opacity: 0.85; }
.label { color: var(--text-muted); font-size: 0.8rem; font-weight: 700; }
</style>
