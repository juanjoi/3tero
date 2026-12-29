<script setup lang="ts">
// Rows of print attempts, under the 3MF they were logged from.
const props = defineProps<{ project: ProjectDetail, prints: ProjectDetail['prints'] }>()
const emit = defineEmits<{ update: [project: ProjectDetail] }>()
const onError = useApiError()
const { upload } = useUpload()

const RESULT_META: Record<PrintResult, { label: string, color: string }> = {
  success: { label: 'Correcta', color: '#15803D' },
  partial: { label: 'Parcial', color: '#EAB308' },
  failed: { label: 'Fallida', color: '#DC2626' },
}

const fmtDate = (d: string) => new Date(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
function meta(p: ProjectDetail['prints'][number]) {
  return [fmtDate(p.printedAt), p.grams ? `${Math.round(p.grams)} g` : null, p.minutes ? formatMinutes(p.minutes) : null].filter(Boolean).join(' · ')
}

const confirm = useConfirm()
async function remove(id: string) {
  if (!await confirm.ask({ title: '¿Borrar la impresión?', text: 'Se borran también sus fotos. No se puede deshacer.', action: 'Borrar', danger: true })) return
  try {
    emit('update', await $fetch<ProjectDetail>(`/api/projects/${props.project.id}/prints/${id}`, { method: 'DELETE' }))
  }
  catch (err) { onError(err) }
}

const photoInput = useTemplateRef<HTMLInputElement>('photoInput')
const photoTarget = ref<string | null>(null)
function addPhotos(id: string) {
  photoTarget.value = id
  photoInput.value?.click()
}
async function onPhotos(e: Event) {
  const files = [...((e.target as HTMLInputElement).files ?? [])]
  ;(e.target as HTMLInputElement).value = ''
  if (!files.length || !photoTarget.value) return
  try {
    emit('update', await upload<ProjectDetail>(`/api/projects/${props.project.id}/prints/${photoTarget.value}/images`, files))
  }
  catch (err) { onError(err, 'No se pudo subir la foto') }
}
</script>

<template>
  <div class="prints">
    <div v-for="p in prints" :key="p.id" class="print" :style="{ '--result': RESULT_META[p.result].color }">
      <div class="print-head">
        <div class="print-text">
          <span class="row-title">{{ RESULT_META[p.result].label }}</span>
          <span class="row-sub">{{ meta(p) }}</span>
          <ColorSwatches v-if="p.filaments.length" :colors="p.filaments.map(f => f.colorHex)" />
        </div>
        <span class="cost">{{ formatEuro(p.cost) }}</span>
        <button type="button" class="cell-btn" aria-label="Añadir fotos" @click="addPhotos(p.id)"><Icon name="camera" /></button>
        <button type="button" class="cell-btn danger" aria-label="Borrar la impresión" @click="remove(p.id)"><Icon name="trash-2" /></button>
      </div>
      <p v-if="p.notes" class="notes">{{ p.notes }}</p>
      <div v-if="p.images.length" class="photos">
        <a v-for="img in p.images" :key="img.id" :href="img.url" target="_blank">
          <SafeImg :src="img.thumbUrl ?? img.url" alt="Foto de la impresión" size="sm" />
        </a>
      </div>
    </div>

    <input ref="photoInput" type="file" accept="image/*" multiple hidden @change="onPhotos">
  </div>
</template>

<style scoped>
.print { border-top: 1px solid var(--border); background: var(--surface-2); box-shadow: inset 3px 0 0 var(--result); }
.print-head { display: flex; align-items: stretch; min-height: 3rem; }
.print-text { flex: 1; min-width: 0; display: grid; gap: 0.15rem; align-content: center; padding: 0.5rem 0.75rem 0.5rem 1rem; }
.cost { align-self: center; padding: 0 0.75rem; font-weight: 800; }
.print-head .cell-btn { border-left: 1px solid var(--border); }
.notes { margin: 0; padding: 0 1rem 0.75rem; color: var(--text-muted); white-space: pre-line; }
.photos { display: flex; gap: 1px; overflow-x: auto; border-top: 1px solid var(--border); background: var(--border); }
.photos a { flex: none; width: 5rem; height: 5rem; }
.photos img { width: 100%; height: 100%; object-fit: cover; display: block; }
</style>
