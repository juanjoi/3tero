<script setup lang="ts">
// Editable list of filaments used by a file or a print: type (priced as PLA or PETG), colour from the 3MF, grams.
const lines = defineModel<FilamentLine[]>({ required: true })

const typeItems = computed(() => {
  const extra = lines.value.map(l => l.type).filter(t => t && !(PRICED_FILAMENTS as readonly string[]).includes(t))
  return [...PRICED_FILAMENTS, ...new Set(extra)]
})
</script>

<template>
  <div class="lines">
    <div v-for="(f, i) in lines" :key="i" class="line">
      <span class="dot" :style="{ background: f.colorHex ?? 'transparent' }" />
      <select v-model="f.type" class="select" aria-label="Tipo de filamento">
        <option v-for="t in typeItems" :key="t" :value="t">{{ t }}</option>
      </select>
      <span class="grams">
        <input v-model.number="f.grams" type="number" min="0" step="1" inputmode="decimal" class="input" aria-label="Gramos">
        <span class="muted">g</span>
      </span>
      <button type="button" class="btn btn-ghost btn-icon" aria-label="Quitar" @click="lines.splice(i, 1)"><Icon name="x" :size="18" /></button>
    </div>
  </div>
</template>

<style scoped>
.lines { display: grid; gap: 0.5rem; }
.line { display: flex; align-items: center; gap: 0.5rem; }
.dot { flex: none; width: 1.1rem; height: 1.1rem; border: 1px solid var(--border-strong); }
.line .select { flex: 1; min-width: 0; }
.grams { display: flex; align-items: center; gap: 0.35rem; }
.grams .input { width: 6rem; }
</style>
