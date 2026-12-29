<script setup lang="ts">
const props = defineProps<{ project: ProjectDetail }>()
const emit = defineEmits<{ update: [project: ProjectDetail] }>()
const onError = useApiError()
const toast = useToast()
const { upload, progress, uploading, header } = useUpload()
const input = useTemplateRef<HTMLInputElement>('input')
const { data: limits } = useFetch('/api/settings/storage', { key: 'storage' })

// Two lists: 3D models (STL, STEP) and print files (every 3MF, sliced or not), each with its own actions.
const models = computed(() => props.project.files.filter(f => f.format !== '3mf'))
const printFiles = computed(() => props.project.files.filter(f => f.format === '3mf'))
/** The 3D viewer reads STL and 3MF; STEP has no preview. */
const viewable = (f: ProjectFile) => f.format !== 'step'
const profile = computed(() => props.project.imported?.profile ?? null)
const { openLink } = useBambu()
const { usable } = useBrokenImages()

// Two tabs, Modelos 3D and Impresión; the open one lives in the address (?files=models|print) so the print
// page can come back to it. Impresión opens first once there is anything to print or printed.
const route = useRoute()
const tab = computed<'models' | 'print'>({
  get: () => {
    const q = route.query.files
    if (q === 'models' || q === 'print') return q
    return printFiles.value.length || props.project.prints.length || profile.value || !models.value.length ? 'print' : 'models'
  },
  set: v => navigateTo({ query: { ...route.query, files: v }, hash: route.hash }, { replace: true }),
})

// The queue holds a project with one of its 3MF.
const queueing = ref<string | null>(null)
async function addToQueue(fileId: string) {
  queueing.value = fileId
  try {
    const { queued } = await $fetch('/api/queue', { method: 'POST', body: { projectId: props.project.id, fileId } })
    emit('update', { ...props.project, queued })
    toast.add({ title: 'Añadido a la cola', actions: [{ label: 'Ver cola', to: '/queue' }] })
  }
  catch (err) { onError(err) }
  finally { queueing.value = null }
}
// Print attempts go under the 3MF they were logged from (every print has one)
const printsOf = (f: ProjectFile) => props.project.prints.filter(p => p.fileId === f.id)

// Expanded row (no popups): actions bar + inline 3D viewer or inline editor
const openId = ref<string | null>(null)
const mode = ref<'actions' | 'view' | 'edit'>('actions')
function toggle(f: ProjectFile) {
  if (openId.value === f.id) { openId.value = null; return }
  openId.value = f.id
  mode.value = 'actions'
}
function view(f: ProjectFile) {
  openId.value = f.id
  mode.value = 'view'
}
function edit(f: ProjectFile) {
  openId.value = f.id
  mode.value = 'edit'
}

const viewerBox = useTemplateRef<HTMLElement[]>('viewerBox')
function fullscreen() {
  const el = viewerBox.value?.[0]
  if (!el) return
  if (document.fullscreenElement) document.exitFullscreen()
  else el.requestFullscreen?.().catch(() => {})
}

async function onFile(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  ;(e.target as HTMLInputElement).value = ''
  if (!file) return
  if (limits.value && file.size > limits.value.maxModelBytes) {
    onError({ statusMessage: `El fichero supera el máximo de ${formatBytes(limits.value.maxModelBytes)}` })
    return
  }
  if (limits.value && file.size > limits.value.warnModelBytes) {
    toast.add({ title: `Fichero grande (${formatBytes(file.size)}), puede tardar un poco` })
  }
  try {
    const updated = await upload<ProjectDetail>(`/api/projects/${props.project.id}/files`, [file])
    emit('update', updated)
    const created = updated.files.find(f => f.id === header('x-file-id'))
    if (!created) return
    afterUpload(created)
    const check = header('x-source-check')
    if (check === 'match') toast.add({ title: 'Es el 3MF del modelo importado de MakerWorld' })
    if (check === 'mismatch') {
      toast.add({ title: 'Este 3MF es de otro modelo de MakerWorld', description: '¿Seguro que es el proyecto correcto?', color: 'warning' })
    }
  }
  catch (err) {
    onError(err, 'No se pudo subir el fichero')
  }
}

/** Hints after an upload: status suggestion, fit warning, manual data entry. */
function afterUpload(f: ProjectFile) {
  if (f.fitsPrinter === false) {
    toast.add({ title: 'Este modelo no cabe en la A1 mini (180 mm)', color: 'warning' })
  }
  if (f.kind === 'model' && props.project.status === 'idea') {
    toast.add({
      title: 'Modelo subido',
      description: '¿Pasar el proyecto a «Modelado»?',
            actions: [{ label: 'Pasar a Modelado', onClick: () => { setStatus('modeling') } }],
    })
  }
  if (f.kind === 'sliced' && (props.project.status === 'idea' || props.project.status === 'modeling')) {
    toast.add({
      title: 'Fichero laminado subido',
      description: '¿Pasar el proyecto a «Laminado»?',
            actions: [{ label: 'Pasar a Laminado', onClick: () => { setStatus('sliced') } }],
    })
  }
  if (f.kind === 'sliced' && !f.filaments.length && !f.estMinutes) edit(f)
}

async function setStatus(status: ProjectStatus) {
  try {
    emit('update', await $fetch<ProjectDetail>(`/api/projects/${props.project.id}/status`, { method: 'POST', body: { status } }))
  }
  catch (err) { onError(err) }
}

async function patch(f: ProjectFile, body: Record<string, unknown>) {
  try {
    emit('update', await $fetch<ProjectDetail>(`/api/projects/${props.project.id}/files/${f.id}`, { method: 'PATCH', body }))
  }
  catch (err) { onError(err) }
}

const confirm = useConfirm()
async function remove(f: ProjectFile) {
  if (!await confirm.ask({ title: `¿Borrar «${f.label ?? f.originalName}»?`, text: printsOf(f).length ? `Se borran también sus ${printsOf(f).length === 1 ? 'impresión registrada' : `${printsOf(f).length} impresiones registradas`} y sus entradas de la cola. No se puede deshacer.` : 'Se borra el fichero y sus entradas de la cola. No se puede deshacer.', action: 'Borrar', danger: true })) return
  try {
    emit('update', await $fetch<ProjectDetail>(`/api/projects/${props.project.id}/files/${f.id}`, { method: 'DELETE' }))
    openId.value = null
  }
  catch (err) { onError(err) }
}

/** Second line of a row: format, plates and size (the print figures go in their own cells). */
function meta(f: ProjectFile) {
  const parts = [f.format.toUpperCase()]
  if (f.plates && f.plates > 1) parts.push(`${f.plates} placas`)
  parts.push(formatBytes(f.size))
  return parts.join(' · ')
}
const date = (d: string) => new Date(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })

// Which list asked for a file, only to pick what the file picker offers
const accept = ref('.stl,.step,.stp')
function pick(kind: 'model' | 'sliced') {
  accept.value = kind === 'sliced' ? '.3mf' : '.stl,.step,.stp'
  nextTick(() => input.value?.click())
}
</script>

<template>
  <div id="ficheros" class="files">
    <div class="tabs-row">
      <div class="tabs" role="tablist">
        <button type="button" role="tab" class="tab" :aria-selected="tab === 'models'" @click="tab = 'models'">
          Modelos 3D<span v-if="models.length" class="n">{{ models.length }}</span>
        </button>
        <button type="button" role="tab" class="tab" :aria-selected="tab === 'print'" @click="tab = 'print'">
          Laminados<span v-if="printFiles.length + project.prints.length" class="n">{{ printFiles.length + project.prints.length }}</span>
        </button>
      </div>
    </div>

    <!-- 3D models -->
    <section v-if="tab === 'models'" id="modelos" role="tabpanel">
      <div v-for="f in models" :key="f.id" class="file" :class="{ open: openId === f.id }">
        <div class="file-row">
          <button type="button" class="thumb" :aria-label="viewable(f) ? 'Ver en 3D' : f.originalName" @click="viewable(f) ? view(f) : toggle(f)">
            <SafeImg v-if="usable(f.thumbnailUrl)" :src="f.thumbnailUrl" :placeholder="false" />
            <span v-else class="fmt">{{ f.format }}</span>
            <Icon v-if="viewable(f)" name="rotate-3d" :size="14" class="rot" />
          </button>
          <button type="button" class="file-text" @click="toggle(f)">
            <span class="name-line">
              <span class="row-title truncate">{{ f.label ?? f.originalName }}</span>
              <Icon
                v-if="f.fitsPrinter !== null"
                :name="f.fitsPrinter ? 'check-circle-2' : 'triangle-alert'"
                :size="16"
                :class="f.fitsPrinter ? 'fits' : 'no-fit'"
                :label="f.fitsPrinter ? 'Cabe en la A1 mini' : 'No cabe en la A1 mini'"
              />
            </span>
            <span class="row-sub truncate">{{ meta(f) }}<template v-if="f.bboxX"> · {{ f.bboxX }} × {{ f.bboxY }} × {{ f.bboxZ ?? '?' }} mm</template></span>
          </button>
          <button type="button" class="chev" :aria-label="openId === f.id ? 'Cerrar' : 'Acciones'" :aria-expanded="openId === f.id" @click="toggle(f)">
            <Icon :name="openId === f.id ? 'chevron-up' : 'chevron-down'" />
          </button>
        </div>

        <Transition name="expand">
          <div v-if="openId === f.id" class="file-open">
            <p v-if="f.fitsPrinter === false" class="note warn">No cabe en la A1 mini (180 × 180 × 180 mm).</p>
            <p v-if="f.notes && mode !== 'edit'" class="note">{{ f.notes }}</p>
            <div class="file-actions">
              <button v-if="viewable(f)" type="button" class="fa" :aria-pressed="mode === 'view'" @click="mode = mode === 'view' ? 'actions' : 'view'">
                <Icon name="rotate-3d" :size="18" /> 3D
              </button>
              <button type="button" class="fa" :aria-pressed="mode === 'edit'" @click="mode = mode === 'edit' ? 'actions' : 'edit'">
                <Icon name="pencil" :size="18" /> Datos
              </button>
              <a v-if="openLink(project.id, f)" class="fa bambu" :href="openLink(project.id, f)!.href" :title="`Abrir con ${openLink(project.id, f)!.label}`">
                <Icon name="external-link" :size="18" /> {{ openLink(project.id, f)!.label }}
              </a>
              <a class="fa" :href="`/api/projects/${project.id}/files/${f.id}/download`" target="_blank" aria-label="Descargar"><Icon name="download" :size="18" /></a>
              <span class="spacer" />
              <button type="button" class="fa danger" aria-label="Borrar el modelo" @click="remove(f)"><Icon name="trash-2" :size="18" /></button>
            </div>

            <div v-if="mode === 'view' && f.format !== 'step'" ref="viewerBox" class="viewer-box viewer">
              <ClientOnly>
                <ModelViewer :url="f.url" :format="f.format" :color="f.filaments[0]?.colorHex ?? undefined" class="viewer-canvas" />
              </ClientOnly>
              <span v-if="f.bboxX" class="dims">{{ f.bboxX }} × {{ f.bboxY }} × {{ f.bboxZ ?? '?' }} mm</span>
              <button type="button" class="full" aria-label="Pantalla completa" @click="fullscreen"><Icon name="maximize" :size="18" /></button>
            </div>

            <FileEditor v-if="mode === 'edit'" :key="f.id" :project="project" :file="f" @update="emit('update', $event)" @close="mode = 'actions'" />
          </div>
        </Transition>
      </div>
      <button type="button" class="add-file" :disabled="uploading" @click="pick('model')">
        <Icon name="plus" :size="18" /> {{ models.length ? 'Añadir modelo 3D' : 'Sube el STL o el STEP del modelo' }}
      </button>
    </section>

    <!-- Printing: each sliced 3MF with its filament, time and cost and the attempts logged with it;
         then the attempts logged without a print file -->
    <section v-else id="impresion" role="tabpanel">
      <NuxtLink v-if="project.queued" to="/queue" class="note queued">
        <Icon name="list-ordered" :size="18" />
        En la cola de impresión{{ project.queued > 1 ? ` (${project.queued} veces)` : '' }} · ver cola
      </NuxtLink>

      <div v-for="f in printFiles" :key="f.id" class="file" :class="{ final: f.final, open: openId === f.id }">
        <div class="file-row">
          <div class="thumb static">
            <SafeImg v-if="usable(f.thumbnailUrl)" :src="f.thumbnailUrl" :placeholder="false" />
            <span v-else class="fmt">{{ f.format }}</span>
          </div>
          <button type="button" class="file-text" @click="toggle(f)">
            <span class="name-line">
              <span class="row-title truncate">{{ f.label ?? f.originalName }}</span>
              <span v-if="f.final" class="tag final-tag">Final</span>
            </span>
            <span class="row-sub truncate">{{ meta(f) }} · {{ date(f.createdAt) }}</span>
          </button>
          <NuxtLink
            :to="{ path: `/projects/${project.id}/print`, query: { file: f.id } }"
            class="chev print-cell"
            aria-label="Registrar una impresión con este laminado"
            title="Registrar impresión"
          ><Icon name="printer" /></NuxtLink>
          <button type="button" class="chev" :aria-label="openId === f.id ? 'Cerrar' : 'Acciones'" :aria-expanded="openId === f.id" @click="toggle(f)">
            <Icon :name="openId === f.id ? 'chevron-up' : 'chevron-down'" />
          </button>
        </div>
        <div class="facts">
          <div class="fact">
            <span class="k">Filamento</span>
            <span class="v">{{ f.grams ? `${Math.round(f.grams)} g` : '—' }}</span>
            <ColorSwatches v-if="f.filaments.length" :colors="f.filaments.map(x => x.colorHex)" />
          </div>
          <div class="fact">
            <span class="k">Tiempo</span>
            <span class="v">{{ formatMinutes(f.estMinutes) }}</span>
          </div>
          <div class="fact">
            <span class="k">Coste</span>
            <span class="v">{{ f.filaments.length ? formatEuro(f.cost) : '—' }}</span>
          </div>
        </div>

        <Transition name="expand">
          <div v-if="openId === f.id" class="file-open">
            <p v-if="f.notes && mode !== 'edit'" class="note">{{ f.notes }}</p>
            <ul v-if="f.filaments.length && mode !== 'edit'" class="fil-list">
              <li v-for="x in f.filaments" :key="x.slot">
                <span class="dot" :style="{ background: x.colorHex ?? 'transparent' }" />
                <span class="grow">{{ x.type }}</span>
                <span class="muted">{{ Math.round(Number(x.grams)) }} g</span>
              </li>
            </ul>
            <div class="file-actions">
              <button type="button" class="fa queue" :disabled="queueing === f.id" title="Añadir este 3MF a la cola" @click="addToQueue(f.id)">
                <span v-if="queueing === f.id" class="spinner" /><Icon v-else name="list-plus" :size="18" /> A la cola
              </button>
              <button type="button" class="fa" :aria-pressed="mode === 'edit'" @click="mode = mode === 'edit' ? 'actions' : 'edit'">
                <Icon name="pencil" :size="18" /> Datos
              </button>
              <button v-if="f.kind !== 'sliced'" type="button" class="fa" :aria-pressed="mode === 'view'" @click="mode = mode === 'view' ? 'actions' : 'view'">
                <Icon name="rotate-3d" :size="18" /> 3D
              </button>
              <button type="button" class="fa" :aria-label="f.final ? 'Quitar como final' : 'Marcar como final'" @click="patch(f, { final: !f.final })">
                <Icon :name="f.final ? 'star-off' : 'star'" :size="18" />
              </button>
              <a v-if="openLink(project.id, f)" class="fa bambu" :href="openLink(project.id, f)!.href" :title="`Abrir con ${openLink(project.id, f)!.label}`">
                <Icon name="external-link" :size="18" /> {{ openLink(project.id, f)!.label }}
              </a>
              <a class="fa" :href="`/api/projects/${project.id}/files/${f.id}/download`" target="_blank" aria-label="Descargar"><Icon name="download" :size="18" /></a>
              <span class="spacer" />
              <button type="button" class="fa danger" aria-label="Borrar el fichero" @click="remove(f)"><Icon name="trash-2" :size="18" /></button>
            </div>
            <div v-if="mode === 'view' && f.kind !== 'sliced'" ref="viewerBox" class="viewer-box viewer">
              <ClientOnly>
                <ModelViewer :url="f.url" format="3mf" :color="f.filaments[0]?.colorHex ?? undefined" class="viewer-canvas" />
              </ClientOnly>
              <button type="button" class="full" aria-label="Pantalla completa" @click="fullscreen"><Icon name="maximize" :size="18" /></button>
            </div>
            <FileEditor v-if="mode === 'edit'" :key="f.id" :project="project" :file="f" @update="emit('update', $event)" @close="mode = 'actions'" />
          </div>
        </Transition>
        <PrintsPanel v-if="printsOf(f).length" :project="project" :prints="printsOf(f)" @update="emit('update', $event)" />
      </div>

      <!-- Print profile chosen when importing: an estimate and where to download the 3MF, until one is uploaded -->
      <div v-if="profile && !printFiles.length" class="file profile">
        <div class="file-row">
          <div class="thumb static"><Icon name="globe" :size="22" class="muted" /></div>
          <div class="file-text">
            <span class="row-title">{{ profile.name }}</span>
            <span class="row-sub">Perfil de MakerWorld · estimación{{ profile.printer ? ` · ${profile.printer}` : '' }}</span>
          </div>
          <a
            :href="`${project.imported!.url}#profileId-${profile.externalId}`"
            target="_blank"
            rel="noopener"
            class="chev"
            aria-label="Descargar el 3MF en MakerWorld"
            title="Descargar el 3MF en MakerWorld"
          ><Icon name="external-link" /></a>
        </div>
        <div class="facts">
          <div class="fact">
            <span class="k">Filamento</span>
            <span class="v">{{ profile.grams ? `${Math.round(profile.grams)} g` : '—' }}</span>
            <ColorSwatches v-if="profile.filaments.length" :colors="profile.filaments.map(x => x.colorHex)" />
          </div>
          <div class="fact"><span class="k">Tiempo</span><span class="v">{{ formatMinutes(profile.minutes) }}</span></div>
          <div class="fact"><span class="k">Coste</span><span class="v">{{ formatEuro(profile.cost) }}</span></div>
        </div>
      </div>


      <button type="button" class="add-file" :disabled="uploading" @click="pick('sliced')">
        <Icon name="plus" :size="18" /> {{ printFiles.length ? 'Añadir 3MF' : 'Sube el 3MF de Bambu Studio' }}
      </button>

    </section>

    <div v-if="uploading" class="progress"><span :style="{ width: `${progress}%` }" /></div>
    <input ref="input" type="file" :accept="accept" hidden @change="onFile">
  </div>
</template>

<style scoped>
#ficheros { scroll-margin-top: calc(var(--top-height) + var(--head-h, var(--row))); }
.tabs-row { position: sticky; top: calc(var(--top-height) + var(--head-h, var(--row))); z-index: 4; display: flex; align-items: stretch; min-height: var(--row); border-bottom: 1px solid var(--border); background: var(--surface-2); }
.tabs { flex: 1; min-width: 0; display: flex; }
.tab {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  padding: 0 0.6rem;
  border: 0;
  border-bottom: 3px solid transparent;
  background: none;
  color: var(--text-muted);
  font-weight: 800;
  white-space: nowrap;
  cursor: pointer;
}
.tab + .tab { border-left: 1px solid var(--border); }
.tab[aria-selected="true"] { border-bottom-color: var(--brand); background: var(--accent-soft); color: var(--accent-strong); }
.tab .n { font-size: 0.75rem; opacity: 0.7; }
.queued { display: flex; align-items: center; gap: 0.5rem; color: var(--accent); font-weight: 700; text-decoration: none; }
.file { border-bottom: 1px solid var(--border); background: var(--surface); }
.file.final { box-shadow: inset 3px 0 0 var(--accent); }
.file.profile { border-left: 3px dashed var(--border-strong); }
.file-row { display: flex; align-items: stretch; min-height: 4.5rem; }
.thumb {
  position: relative;
  flex: none;
  width: 4.5rem;
  display: grid;
  place-items: center;
  border: 0;
  border-right: 1px solid var(--border);
  background: var(--surface-2);
  cursor: pointer;
}
.thumb.static { cursor: default; }
.thumb img { width: 100%; height: 100%; object-fit: contain; }
.fmt { color: var(--text-muted); font-size: 0.75rem; font-weight: 800; text-transform: uppercase; }
.rot { position: absolute; right: 0.25rem; bottom: 0.25rem; color: var(--text-muted); }
.file-text { flex: 1; min-width: 0; display: grid; gap: 0.15rem; align-content: center; padding: 0.5rem 0.75rem; border: 0; background: none; color: var(--text); text-align: left; cursor: pointer; }
div.file-text { cursor: default; }
.name-line { display: flex; align-items: center; gap: 0.4rem; min-width: 0; }
.final-tag { background: var(--accent); color: var(--accent-text); text-transform: uppercase; letter-spacing: 0.05em; }
.fits { color: var(--ok-fg); }
.no-fit { color: var(--danger); }
.chev { flex: none; display: grid; place-items: center; width: 3rem; border: 0; border-left: 1px solid var(--border); background: none; color: var(--text-muted); cursor: pointer; }
.chev:hover { background: var(--surface-2); color: var(--accent); }
.print-cell { color: var(--accent); }
.facts { display: grid; grid-template-columns: repeat(3, 1fr); border-top: 1px solid var(--border); }
.fact { display: grid; gap: 0.1rem; align-content: start; padding: 0.5rem 0.75rem; }
.fact + .fact { border-left: 1px solid var(--border); }
.k { color: var(--text-muted); font-size: 0.7rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; }
.v { font-size: 1.1rem; font-weight: 800; }
.file-open { border-top: 1px solid var(--border); }
.fil-list { margin: 0; padding: 0; list-style: none; border-bottom: 1px solid var(--border); }
.fil-list li { display: flex; align-items: center; gap: 0.6rem; padding: 0.45rem 1rem; font-size: 0.9rem; }
.fil-list li + li { border-top: 1px solid var(--border); }
.fil-list .grow { flex: 1; }
.dot { flex: none; width: 0.9rem; height: 0.9rem; border: 1px solid var(--border-strong); }
.file-actions { display: flex; flex-wrap: wrap; border-bottom: 1px solid var(--border); background: var(--surface-2); }
.fa {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  min-width: 3rem;
  min-height: 3rem;
  justify-content: center;
  padding: 0 0.75rem;
  border: 0;
  border-right: 1px solid var(--border);
  background: none;
  color: var(--text);
  font-weight: 700;
  font-size: 0.9rem;
  text-decoration: none;
  cursor: pointer;
}
.fa:hover { background: var(--surface); }
.fa[aria-pressed="true"] { background: var(--accent-soft); color: var(--accent-strong); }
.fa.primary { background: var(--accent); color: var(--accent-text); }
.fa.primary:hover { filter: brightness(1.06); }
.fa.bambu, .fa.queue { color: var(--accent); }
.fa.danger { color: var(--danger); border-right: 0; border-left: 1px solid var(--border); }
.spacer { flex: 1; }
.viewer { position: relative; overflow: hidden; background: var(--surface-2); border-bottom: 1px solid var(--border); }
.viewer-canvas { height: 55dvh; min-height: 18rem; }
.dims { position: absolute; top: 0; left: 0; padding: 0.3rem 0.6rem; background: color-mix(in srgb, var(--surface) 85%, transparent); font-size: 0.8rem; }
.full { position: absolute; top: 0; right: 0; display: grid; place-items: center; width: 2.75rem; height: 2.75rem; border: 0; background: color-mix(in srgb, var(--surface) 85%, transparent); color: var(--text); cursor: pointer; }
.add-file {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  width: 100%;
  min-height: var(--row);
  border: 0;
  border-bottom: 1px solid var(--border);
  background: var(--surface);
  color: var(--accent);
  font-weight: 700;
  cursor: pointer;
}
.add-file:hover:not(:disabled) { background: var(--surface-2); }
.add-file:disabled { color: var(--text-muted); cursor: wait; }
</style>
