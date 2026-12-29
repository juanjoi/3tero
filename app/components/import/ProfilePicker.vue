<script setup lang="ts">
// Radio list of the print profiles sliced for our printer (others are not imported).
const props = defineProps<{ profiles: ImportProfile[], printer: string }>()
const selected = defineModel<string | null>({ required: true })

const ordered = computed(() => props.profiles)
const showAll = ref(false)
const visible = computed(() => {
  if (showAll.value) return ordered.value
  const first = ordered.value.slice(0, 4)
  const sel = ordered.value.find(p => p.externalId === selected.value)
  return sel && !first.includes(sel) ? [...first, sel] : first
})

function facts(p: ImportProfile) {
  return [
    p.grams ? `${Math.round(p.grams)} g` : null,
    p.minutes ? formatMinutes(p.minutes) : null,
    p.plates ? `${p.plates} placa${p.plates > 1 ? 's' : ''}` : null,
    p.needAms ? 'AMS' : null,
  ].filter(Boolean).join(' · ')
}
</script>

<template>
  <div class="picker" role="radiogroup" aria-label="Perfil de impresión">
    <button
      v-for="p in visible"
      :key="p.externalId"
      type="button"
      role="radio"
      class="profile"
      :aria-checked="selected === p.externalId"
      @click="selected = p.externalId"
    >
      <span class="radio"><span /></span>
      <span class="text">
        <span class="row-title">{{ p.name }}</span>
        <span class="row-sub">{{ facts(p) }}</span>
        <ColorSwatches v-if="p.filaments.length" :colors="p.filaments.map(f => f.colorHex)" />
      </span>
    </button>
    <button
      v-if="ordered.length > visible.length || showAll"
      type="button"
      class="more"
      @click="showAll = !showAll"
    >
      {{ showAll ? 'Ver menos' : `Ver todos los perfiles (${ordered.length})` }}
    </button>
    <p class="row-sub hint">Todos están laminados para tu impresora ({{ printer }}).</p>
  </div>
</template>

<style scoped>
.profile {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  width: 100%;
  padding: 0.75rem 1rem;
  border: 0;
  border-bottom: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  text-align: left;
  cursor: pointer;
}
.profile:hover { background: var(--surface-2); }
.profile[aria-checked="true"] { background: var(--accent-soft); box-shadow: inset 3px 0 0 var(--accent); }
.radio { flex: none; display: grid; place-items: center; width: 1.25rem; height: 1.25rem; margin-top: 0.1rem; border: 2px solid var(--border-strong); border-radius: 50%; }
.profile[aria-checked="true"] .radio { border-color: var(--accent); }
.profile[aria-checked="true"] .radio > span { width: 0.6rem; height: 0.6rem; border-radius: 50%; background: var(--accent); }
.text { display: grid; gap: 0.2rem; min-width: 0; }
.more { width: 100%; min-height: var(--tap); border: 0; border-bottom: 1px solid var(--border); background: var(--surface); color: var(--accent); font-weight: 700; cursor: pointer; }
.hint { margin: 0; padding: 0.5rem 1rem; }
</style>
