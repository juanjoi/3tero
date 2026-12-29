<script setup lang="ts">
const props = defineProps<{ project: ProjectDetail, file: ProjectFile }>()
const emit = defineEmits<{ update: [project: ProjectDetail], close: [] }>()
const onError = useApiError()

const { data: prices } = useFetch('/api/settings/prices', { key: 'prices' })

const state = reactive({
  label: props.file.label ?? '',
  notes: props.file.notes ?? '',
  hours: props.file.estMinutes ? Math.floor(props.file.estMinutes / 60) : undefined as number | undefined,
  minutes: props.file.estMinutes ? props.file.estMinutes % 60 : undefined as number | undefined,
  filaments: props.file.filaments.map(f => ({ type: f.type, colorHex: f.colorHex, grams: Number(f.grams) })) as FilamentLine[],
})

const cost = computed(() => (prices.value ? typedFilamentCost(state.filaments, prices.value) : null))

const saving = ref(false)
async function save() {
  saving.value = true
  try {
    const estMinutes = state.hours || state.minutes ? (state.hours ?? 0) * 60 + (state.minutes ?? 0) : null
    const updated = await $fetch<ProjectDetail>(`/api/projects/${props.project.id}/files/${props.file.id}`, {
      method: 'PATCH',
      body: {
        label: state.label,
        notes: state.notes,
        estMinutes,
        filaments: state.filaments.filter(f => f.type.trim()),
      },
    })
    emit('update', updated)
    emit('close')
  }
  catch (err) {
    onError(err, 'No se pudo guardar')
  }
  finally {
    saving.value = false
  }
}
</script>

<template>
  <form class="form editor" @submit.prevent="save">
    <label class="field">
      <span class="label">Etiqueta</span>
      <input v-model="state.label" class="input" placeholder="v2 · paredes más gruesas" maxlength="200">
    </label>

    <div class="field">
      <span class="label">Tiempo estimado</span>
      <span class="time">
        <input v-model.number="state.hours" type="number" min="0" inputmode="numeric" class="input" placeholder="0" aria-label="Horas"><span class="muted">h</span>
        <input v-model.number="state.minutes" type="number" min="0" max="59" inputmode="numeric" class="input" placeholder="0" aria-label="Minutos"><span class="muted">min</span>
      </span>
    </div>

    <div class="field">
      <span class="label-line">
        <span class="label">Filamentos</span>
        <button
          type="button"
          class="btn btn-ghost add"
          :disabled="state.filaments.length >= 4"
          @click="state.filaments.push({ type: 'PLA', colorHex: null, grams: 0 })"
        >
          <Icon name="plus" :size="16" /> Añadir
        </button>
      </span>
      <FilamentLines v-model="state.filaments" />
      <span class="cost">Coste: <strong>{{ formatEuro(cost) }}</strong></span>
    </div>

    <label class="field">
      <span class="label">Notas</span>
      <textarea v-model="state.notes" class="textarea" rows="2" placeholder="Qué cambia en esta versión" />
    </label>

    <div class="form-actions">
      <button type="button" class="btn btn-ghost" @click="emit('close')">Cancelar</button>
      <button type="submit" class="btn btn-primary" :disabled="saving"><span v-if="saving" class="spinner" />Guardar</button>
    </div>
  </form>
</template>

<style scoped>
.editor { box-shadow: inset 3px 0 0 var(--accent); }
.time { display: flex; align-items: center; gap: 0.4rem; }
.time .input { width: 5.5rem; }
.label-line { display: flex; align-items: center; justify-content: space-between; }
.label-line .label { color: var(--text-muted); font-size: 0.8rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; }
.add { min-height: 2.25rem; padding: 0 0.5rem; color: var(--accent); }
.cost { justify-self: end; font-size: 0.95rem; }
</style>
