<script setup lang="ts">
// Create/edit form for a filament of the list, opened in place.
const props = defineProps<{ filament?: Filament | null }>()
const emit = defineEmits<{ saved: [], cancel: [] }>()
const onError = useApiError()

const TYPES = ['PLA', 'PLA Matte', 'PLA Silk', 'PETG', 'TPU', 'ABS', 'ASA', 'PLA-CF', 'PETG-CF']
const state = reactive({
  type: props.filament?.type ?? 'PLA',
  brand: props.filament?.brand ?? '',
  colorName: props.filament?.colorName ?? '',
  colorHex: props.filament?.colorHex ?? '#1F2937',
})
const saving = ref(false)
const valid = computed(() => filamentSchema.safeParse(state).success)

async function save() {
  if (!valid.value) return
  saving.value = true
  try {
    const body = { ...state, colorHex: state.colorHex.toUpperCase() }
    if (props.filament) await $fetch(`/api/filaments/${props.filament.id}`, { method: 'PATCH', body })
    else await $fetch('/api/filaments', { method: 'POST', body })
    emit('saved')
  }
  catch (err) { onError(err, 'No se pudo guardar') }
  finally { saving.value = false }
}
</script>

<template>
  <form class="form editor" @submit.prevent="save">
    <div class="field-pair">
      <label class="field">
        <span class="label">Tipo</span>
        <input v-model="state.type" class="input" list="filament-types" required maxlength="40">
        <datalist id="filament-types"><option v-for="t in TYPES" :key="t" :value="t" /></datalist>
      </label>
      <label class="field">
        <span class="label">Marca</span>
        <input v-model="state.brand" class="input" placeholder="Bambu, Sunlu…" maxlength="200">
      </label>
    </div>
    <div class="field-pair">
      <label class="field">
        <span class="label">Color</span>
        <input v-model="state.colorName" class="input" placeholder="Negro" required maxlength="60">
      </label>
      <label class="field">
        <span class="label">Muestra</span>
        <span class="swatch-field">
          <input v-model="state.colorHex" type="color" class="picker" aria-label="Elegir color">
          <input v-model="state.colorHex" class="input mono" maxlength="7" aria-label="Color en hexadecimal">
        </span>
      </label>
    </div>
    <div class="form-actions">
      <button type="button" class="btn btn-ghost" @click="emit('cancel')">Cancelar</button>
      <button type="submit" class="btn btn-primary" :disabled="saving || !valid">{{ filament ? 'Guardar' : 'Añadir' }}</button>
    </div>
  </form>
</template>

<style scoped>
.editor { grid-column: 1 / -1; box-shadow: inset 3px 0 0 var(--accent); }
.swatch-field { display: flex; gap: 0.5rem; }
.picker { flex: none; width: var(--tap); height: var(--tap); padding: 0; border: 1px solid var(--border); background: none; cursor: pointer; }
.mono { font-family: ui-monospace, monospace; }
</style>
