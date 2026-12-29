<script setup lang="ts">
// Full page (not a popup) to log a print attempt of a project.
const route = useRoute()
const id = route.params.id as string
const { data: project, error } = await useFetch(`/api/projects/${id}`)
if (error.value || !project.value) throw createError({ statusCode: 404, statusMessage: 'Proyecto no encontrado', fatal: true })
const props = { project: project.value! }
useHead({ title: () => `Registrar impresión · ${props.project.title}` })
const onError = useApiError()
const toast = useToast()
const { upload } = useUpload()

const { data: prices } = useFetch('/api/settings/prices', { key: 'prices' })

const RESULTS: { value: PrintResult, label: string, icon: IconName }[] = [
  { value: 'success', label: 'Correcta', icon: 'check' },
  { value: 'partial', label: 'Parcial', icon: 'circle-alert' },
  { value: 'failed', label: 'Fallida', icon: 'x' },
]

// A print is always logged from one of the project's 3MF (?file=<id>, else the final / latest one).
// From the print queue (?queue=<item>&file=<file>) a successful print uses up a copy.
const queueItemId = typeof route.query.queue === 'string' ? route.query.queue : undefined
const printFiles = props.project.files.filter(f => f.format === '3mf')
const defaultFile = printFiles.find(f => f.id === route.query.file) ?? printFiles.find(f => f.final) ?? printFiles[0]
const state = reactive({
  fileId: defaultFile?.id ?? '',
  result: 'success' as PrintResult,
  hours: undefined as number | undefined,
  minutes: undefined as number | undefined,
  filaments: [] as FilamentLine[],
  notes: '',
  markPrinted: props.project.status !== 'printed',
  markFinal: !!defaultFile && !defaultFile.final,
})
const photos = ref<File[]>([])
const photoInput = useTemplateRef<HTMLInputElement>('photoInput')

// Pre-fill time and grams from the selected 3MF (editable: a failed print uses less filament)
watch(() => state.fileId, (id) => {
  const f = printFiles.find(x => x.id === id)
  state.filaments = (f?.filaments ?? []).map(x => ({ type: x.type, colorHex: x.colorHex, grams: Number(x.grams) }))
  const minutes = f?.estMinutes
  state.hours = minutes ? Math.floor(minutes / 60) : undefined
  state.minutes = minutes ? minutes % 60 : undefined
  state.markFinal = !!f && !f.final && state.result === 'success'
}, { immediate: true })
watch(() => state.result, (r) => {
  state.markPrinted = r === 'success' && props.project.status !== 'printed'
  const f = props.project.files.find(x => x.id === state.fileId)
  state.markFinal = r === 'success' && !!f && !f.final
})

const fileItems = printFiles.map(f => ({ label: `${f.label ?? f.originalName}${f.final ? ' (final)' : ''}`, value: f.id }))
function onPhotos(e: Event) {
  const input = e.target as HTMLInputElement
  photos.value.push(...(input.files ?? []))
  input.value = ''
}
const cost = computed(() => (prices.value ? typedFilamentCost(state.filaments, prices.value) : null))

const saving = ref(false)
async function save() {
  if (!state.fileId) return
  saving.value = true
  try {
    const minutes = state.hours || state.minutes ? (state.hours ?? 0) * 60 + (state.minutes ?? 0) : null
    const res = await $fetch.raw<ProjectDetail>(`/api/projects/${props.project.id}/prints`, {
      method: 'POST',
      body: {
        fileId: state.fileId,
        result: state.result,
        minutes,
        notes: state.notes,
        filaments: state.filaments.filter(f => f.type.trim() && f.grams > 0),
        markPrinted: state.markPrinted,
        markFinal: state.markFinal,
        queueItemId,
      },
    })
    const printId = res.headers.get('x-print-id')
    if (photos.value.length && printId) {
      await upload<ProjectDetail>(`/api/projects/${props.project.id}/prints/${printId}/images`, photos.value)
    }
    toast.add({ title: 'Impresión registrada' })
    await navigateTo(queueItemId ? '/queue' : { path: `/projects/${id}`, query: { files: 'print' }, hash: '#ficheros' }, { replace: true })
  }
  catch (err) {
    onError(err, 'No se pudo registrar la impresión')
  }
  finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="page print-page">
    <div class="section-row head">
      <NuxtLink :to="`/projects/${id}`" class="cell-btn" aria-label="Volver"><Icon name="arrow-left" :size="22" /></NuxtLink>
      <div class="section-name column">
        <h1>Registrar impresión</h1>
        <span class="sub truncate">{{ props.project.title }}</span>
      </div>
    </div>

    <div v-if="!printFiles.length" class="empty">
      <p>Este proyecto aún no tiene ningún 3MF.</p>
      <NuxtLink :to="{ path: `/projects/${id}`, query: { files: 'print' }, hash: '#ficheros' }" class="btn btn-primary">Subir el 3MF</NuxtLink>
    </div>

    <form v-else class="form" @submit.prevent="save">
      <label class="field">
        <span class="label">3MF impreso</span>
        <select v-model="state.fileId" class="select">
          <option v-for="f in fileItems" :key="f.value" :value="f.value">{{ f.label }}</option>
        </select>
      </label>

      <div class="field">
        <span class="label">Resultado</span>
        <div class="results" role="group" aria-label="Resultado">
          <button
            v-for="r in RESULTS"
            :key="r.value"
            type="button"
            :class="`r-${r.value}`"
            :aria-pressed="state.result === r.value"
            @click="state.result = r.value"
          >
            <Icon :name="r.icon" :size="18" /> {{ r.label }}
          </button>
        </div>
      </div>

      <div class="field">
        <span class="label-line">
          <span class="label">Filamento usado</span>
          <button type="button" class="btn btn-ghost add" @click="state.filaments.push({ type: 'PLA', colorHex: null, grams: 0 })">
            <Icon name="plus" :size="16" /> Añadir
          </button>
        </span>
        <FilamentLines v-model="state.filaments" />
        <span v-if="!state.filaments.length" class="help">Sin filamentos: el coste será 0 €.</span>
      </div>

      <div class="field">
        <span class="label">Tiempo real</span>
        <span class="time">
          <input v-model.number="state.hours" type="number" min="0" inputmode="numeric" class="input" placeholder="0" aria-label="Horas"><span class="muted">h</span>
          <input v-model.number="state.minutes" type="number" min="0" max="59" inputmode="numeric" class="input" placeholder="0" aria-label="Minutos"><span class="muted">min</span>
        </span>
      </div>

      <div class="field">
        <span class="label">Fotos</span>
        <div v-if="photos.length" class="photo-list">
          <span v-for="(p, i) in photos" :key="i" class="tag photo-chip">
            {{ p.name }}
            <button type="button" aria-label="Quitar foto" @click="photos.splice(i, 1)"><Icon name="x" :size="14" /></button>
          </span>
        </div>
        <button type="button" class="btn photo-btn" @click="photoInput?.click()"><Icon name="camera" :size="18" /> Añadir foto del resultado</button>
        <input ref="photoInput" type="file" accept="image/*" multiple hidden @change="onPhotos">
      </div>

      <label class="field">
        <span class="label">Notas</span>
        <textarea v-model="state.notes" class="textarea" rows="2" placeholder="Qué salió bien o mal" />
      </label>

      <label v-if="props.project.status !== 'printed'" class="check">
        <input v-model="state.markPrinted" type="checkbox"> Marcar el proyecto como «Impreso»
      </label>
      <label v-if="state.fileId" class="check">
        <input v-model="state.markFinal" type="checkbox"> Marcar este fichero como versión final
      </label>

      <!-- Bottom bar: live cost and save -->
      <div class="save-bar">
        <span class="cost"><span class="small muted">Coste</span><strong>{{ formatEuro(cost) }}</strong></span>
        <button type="submit" class="btn btn-primary save" :disabled="saving"><span v-if="saving" class="spinner" />Guardar</button>
      </div>
    </form>
  </div>
</template>

<style scoped>
.head { position: sticky; top: var(--top-height); z-index: 5; }
.column { flex-direction: column; align-items: flex-start; justify-content: center; gap: 0; }
.sub { max-width: 100%; color: var(--text); font-size: 0.85rem; font-weight: 600; letter-spacing: 0; text-transform: none; }
.results { display: grid; grid-template-columns: repeat(3, 1fr); border: 1px solid var(--border); }
.results button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  min-height: var(--tap);
  border: 0;
  background: var(--surface);
  font-weight: 700;
  cursor: pointer;
}
.results button + button { border-left: 1px solid var(--border); }
.results .r-success[aria-pressed="true"] { background: var(--ok-bg); color: var(--ok-fg); }
.results .r-partial[aria-pressed="true"] { background: var(--warn-bg); color: var(--warn-fg); }
.results .r-failed[aria-pressed="true"] { background: color-mix(in srgb, var(--danger) 14%, var(--surface)); color: var(--danger); }
.label-line { display: flex; align-items: center; justify-content: space-between; }
.label-line .label { color: var(--text-muted); font-size: 0.8rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; }
.add { min-height: 2.25rem; padding: 0 0.5rem; color: var(--accent); }
.time { display: flex; align-items: center; gap: 0.4rem; }
.time .input { width: 5.5rem; }
.photo-list { display: flex; flex-wrap: wrap; gap: 0.35rem; }
.photo-chip { display: inline-flex; align-items: center; gap: 0.2rem; }
.photo-chip button { display: grid; place-items: center; border: 0; background: none; color: inherit; cursor: pointer; }
.photo-btn { justify-self: start; }
.check {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  min-height: var(--row);
  padding: 0 1rem;
  border-bottom: 1px solid var(--border);
  background: var(--accent-soft);
  font-weight: 600;
  cursor: pointer;
}
.check input { width: 1.15rem; height: 1.15rem; accent-color: var(--accent); }
.save-bar {
  position: sticky;
  bottom: 0;
  z-index: 5;
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.75rem 1rem calc(0.75rem + env(safe-area-inset-bottom));
  border-top: 1px solid var(--border);
  background: color-mix(in srgb, var(--surface) 94%, transparent);
  backdrop-filter: blur(8px);
}
.cost { display: grid; line-height: 1.15; }
.cost strong { font-size: 1.25rem; }
.save { flex: 1; }
</style>
