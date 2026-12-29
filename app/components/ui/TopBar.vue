<script setup lang="ts">
/**
 * The bar at the top, one row of square cells from edge to edge, as in the
 * other apps of the house: the name, a tab per part of the main screen
 * (Proyectos, Filamentos, Cola) with a line under the open one, and Ajustes
 * in a fixed cell on the right.
 */
const { current, progress } = useSections()
const route = useRoute()

const index = computed(() => SECTIONS.findIndex(s => s.id === current.value))
/** The line follows the strip while it is swiped, and the open tab otherwise. */
const position = computed(() => progress.value ?? index.value)
const settingsOpen = computed(() => route.path.startsWith('/settings'))
</script>

<template>
  <div class="bar">
    <NuxtLink to="/" class="cell title" aria-label="3tero, proyectos">
      <svg viewBox="10 4 84 90" class="mark" aria-hidden="true">
        <path d="M18 30 H66 Q84 30 84 44 Q84 58 66 58 H40 M66 58 Q84 58 84 72 Q84 88 66 88 H18" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" />
        <rect x="24" y="14.5" width="13" height="12" rx="2" fill="#86efac" />
        <path d="M47 40.5 H53 A7 7 0 0 1 53 54.5 H47 Z M50.5 44 V51 H53 A3.5 3.5 0 0 0 53 44 Z" fill="#fdba74" fill-rule="evenodd" />
        <polygon points="30,84.5 44,84.5 37,70" fill="#86efac" />
      </svg>
      <span class="brand">tero</span>
    </NuxtLink>

    <nav class="tabs" aria-label="Secciones">
      <NuxtLink
        v-for="s in SECTIONS"
        :key="s.id"
        :to="s.path"
        class="tab"
        :class="{ active: s.id === current }"
        :aria-current="s.id === current ? 'page' : undefined"
      >
        {{ s.label }}
      </NuxtLink>
      <span
        v-if="index >= 0"
        class="indicator"
        :class="{ live: progress !== null }"
        :style="{ transform: `translateX(${position * 100}%)` }"
        aria-hidden="true"
      />
    </nav>

    <NuxtLink to="/settings" class="cell gear" :class="{ on: settingsOpen }" aria-label="Ajustes" title="Ajustes">
      <Icon name="settings" :size="22" />
    </NuxtLink>
  </div>
</template>

<style scoped>
.bar {
  display: flex;
  height: var(--bar-height);
  border-bottom: 1px solid var(--border);
  background: var(--surface);
}
.cell { flex: none; display: flex; align-items: center; height: 100%; text-decoration: none; }

.title {
  gap: 0.1rem;
  padding: 0 0.75rem 0 calc(0.6rem + env(safe-area-inset-left));
  background: var(--brand);
  color: #fff;
}
.title:active { filter: brightness(0.92); }
.mark { width: auto; height: 1.6rem; }
.brand { font-size: 1.15rem; font-weight: 800; letter-spacing: -0.01em; }
@media (max-width: 400px) { .brand { display: none; } }

.tabs { position: relative; flex: 1; min-width: 0; display: flex; }
.tab {
  flex: 1 1 0;
  min-width: 0;
  display: grid;
  place-items: center;
  padding: 0 0.4rem;
  border-right: 1px solid var(--border);
  color: var(--text-muted);
  font-size: 0.95rem;
  font-weight: 700;
  text-decoration: none;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: background-color 0.3s ease, color 0.3s ease;
}
.tab:active:not(.active) { background: var(--surface-2); }
.tab.active { background: var(--accent-soft); color: var(--accent-strong); }
.indicator {
  position: absolute;
  left: 0;
  bottom: 0;
  width: calc(100% / 3);
  height: 3px;
  background: var(--brand);
  pointer-events: none;
  transition: transform 0.45s cubic-bezier(0.45, 0, 0.15, 1);
}
.indicator.live { transition: none; }

.gear {
  justify-content: center;
  width: calc(var(--bar-height) + env(safe-area-inset-right));
  padding-right: env(safe-area-inset-right);
  color: var(--text-muted);
}
.gear:active { background: var(--surface-2); }
.gear.on { background: var(--accent-soft); color: var(--accent-strong); }

@media (prefers-reduced-motion: reduce) {
  .indicator, .tab { transition: none; }
}
</style>
