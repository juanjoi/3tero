<script setup lang="ts">
import { refDebounced } from '@vueuse/core'

/**
 * Proyectos: a search row, a filter cell (status, tags, origin and saved
 * filters) and the projects as a grid of tiles from edge to edge.
 */
const route = useRoute()
const router = useRouter()
const onError = useApiError()

// Filter state lives in the URL (bookmarkable, back-button friendly)
const q = ref(String(route.query.q ?? ''))
const qDebounced = refDebounced(q, 250)
watch(qDebounced, v => setQuery({ q: v || undefined }))
function setQuery(patch: Record<string, string | undefined>) {
  router.replace({ query: { ...route.query, ...patch } })
}

const status = computed<ProjectStatus | null>({
  get: () => (route.query.status as ProjectStatus | undefined) ?? null,
  set: v => setQuery({ status: v ?? undefined }),
})
const selectedTags = computed<string[]>({
  get: () => String(route.query.tags ?? '').split(',').filter(Boolean),
  set: v => setQuery({ tags: v.length ? v.join(',') : undefined }),
})
const makerworld = computed({
  get: () => route.query.source === 'makerworld',
  set: v => setQuery({ source: v ? 'makerworld' : undefined }),
})

const apiQuery = computed(() => ({
  q: route.query.q || undefined,
  tags: route.query.tags || undefined,
  source: route.query.source || undefined,
}))
const { data: projects, status: loadStatus } = await useFetch('/api/projects', { query: apiQuery })
const { data: allTags } = await useFetch<TagWithCount[]>('/api/tags')
const tagNames = computed(() => (allTags.value ?? []).filter(t => t.count > 0).map(t => t.name))
const visible = computed(() => (projects.value ?? []).filter(p => !status.value || p.status === status.value))
const countOf = (s: ProjectStatus) => (projects.value ?? []).filter(p => p.status === s).length

function toggleTag(name: string) {
  selectedTags.value = selectedTags.value.includes(name) ? selectedTags.value.filter(t => t !== name) : [...selectedTags.value, name]
}

const filterOpen = ref(false)
const activeCount = computed(() => (status.value ? 1 : 0) + selectedTags.value.length + (makerworld.value ? 1 : 0))
const summary = computed(() => [
  status.value ? STATUS_META[status.value].label : null,
  ...selectedTags.value.map(t => `#${t}`),
  makerworld.value ? 'MakerWorld' : null,
].filter(Boolean).join(' · '))
function clearFilters() {
  router.replace({ query: q.value ? { q: q.value } : {} })
}

// Saved filters ("smart collections"), shared by the family
const { data: savedFilters } = await useFetch('/api/settings/saved-filters', { key: 'saved-filters', default: () => [] as SavedFilter[] })
const KEYS = ['q', 'status', 'tags', 'source'] as const
const currentQuery = computed<SavedFilter['query']>(() => {
  const out: Record<string, string> = {}
  for (const k of KEYS) if (route.query[k]) out[k] = String(route.query[k])
  return out as SavedFilter['query']
})
const sameQuery = (a: SavedFilter['query'], b: SavedFilter['query']) => KEYS.every(k => (a[k] ?? '') === (b[k] ?? ''))
const activeSaved = computed(() => savedFilters.value.find(f => sameQuery(f.query, currentQuery.value)) ?? null)
const hasQuery = computed(() => Object.keys(currentQuery.value).length > 0)

function applySaved(f: SavedFilter) {
  q.value = f.query.q ?? ''
  router.replace({ query: { ...f.query } })
}
const newName = ref('')
async function persist(next: SavedFilter[]) {
  try {
    savedFilters.value = await $fetch<SavedFilter[]>('/api/settings/saved-filters', { method: 'PUT', body: next })
  }
  catch (err) { onError(err, 'No se pudo guardar el filtro') }
}
async function saveCurrent() {
  if (!newName.value.trim()) return
  await persist([...savedFilters.value, { id: Date.now().toString(36), name: newName.value.trim(), query: currentQuery.value }])
  newName.value = ''
}
const confirm = useConfirm()

async function removeSaved(f: SavedFilter) {
  if (await confirm.ask({ title: `¿Quitar el filtro «${f.name}»?`, action: 'Quitar', danger: true })) {
    await persist(savedFilters.value.filter(x => x.id !== f.id))
  }
}
</script>

<template>
  <div class="panel">
    <!-- Search and actions in one row: the tab above already says this is Proyectos -->
    <div class="head">
      <label class="search">
        <Icon name="search" class="muted" />
        <input v-model="q" type="search" class="search-input" placeholder="Buscar…" aria-label="Buscar proyectos">
        <span v-if="loadStatus === 'pending'" class="spinner muted" />
      </label>
      <button
        type="button"
        class="cell-btn filter"
        :class="{ on: filterOpen }"
        :aria-expanded="filterOpen"
        aria-label="Filtros"
        title="Filtros"
        @click="filterOpen = !filterOpen"
      >
        <Icon name="funnel" />
        <span v-if="activeCount" class="badge">{{ activeCount }}</span>
      </button>
      <NuxtLink to="/import" class="cell-btn" aria-label="Importar de MakerWorld" title="Importar de MakerWorld">
        <Icon name="link" />
      </NuxtLink>
      <NuxtLink to="/projects/new" class="cell-btn" aria-label="Nuevo proyecto" title="Nuevo proyecto">
        <Icon name="plus" :size="24" />
      </NuxtLink>
    </div>

    <Transition name="expand">
      <div v-if="filterOpen" class="filters">
        <div class="filter-group">
          <span class="filter-label">Estado</span>
          <div class="choices">
            <button type="button" class="choice" :aria-pressed="!status" @click="status = null">
              Todos <span class="n">{{ projects?.length ?? 0 }}</span>
            </button>
            <button
              v-for="s in PROJECT_STATUSES"
              :key="s"
              type="button"
              class="choice"
              :aria-pressed="status === s"
              @click="status = status === s ? null : s"
            >
              <span class="dot" :style="{ background: `var(--${s})` }" />
              {{ STATUS_META[s].label }} <span class="n">{{ countOf(s) }}</span>
            </button>
          </div>
        </div>
        <div v-if="tagNames.length" class="filter-group">
          <span class="filter-label">Etiquetas</span>
          <div class="choices">
            <button
              v-for="t in tagNames"
              :key="t"
              type="button"
              class="chip"
              :style="tagStyle(t)"
              :aria-pressed="selectedTags.includes(t)"
              @click="toggleTag(t)"
            >
              {{ t }}
            </button>
          </div>
        </div>
        <div class="filter-group">
          <span class="filter-label">Origen</span>
          <div class="choices">
            <button type="button" class="choice" :aria-pressed="makerworld" @click="makerworld = !makerworld">
              <Icon name="globe" :size="16" /> MakerWorld
            </button>
          </div>
        </div>
        <div class="filter-group">
          <span class="filter-label">Filtros guardados</span>
          <div v-if="savedFilters.length" class="choices">
            <span v-for="f in savedFilters" :key="f.id" class="saved" :class="{ on: activeSaved?.id === f.id }">
              <button type="button" class="choice" :aria-pressed="activeSaved?.id === f.id" @click="applySaved(f)">
                <Icon name="bookmark" :size="16" /> {{ f.name }}
              </button>
              <button type="button" class="choice remove" :aria-label="`Quitar el filtro ${f.name}`" @click="removeSaved(f)">
                <Icon name="x" :size="16" />
              </button>
            </span>
          </div>
          <form v-if="hasQuery && !activeSaved" class="save-form" @submit.prevent="saveCurrent">
            <input v-model="newName" class="input" placeholder="Nombre para guardar este filtro" maxlength="40" aria-label="Nombre del filtro">
            <button type="submit" class="btn" :disabled="!newName.trim()">
              <Icon name="bookmark-plus" :size="18" /> Guardar
            </button>
          </form>
          <p v-else-if="!savedFilters.length" class="muted small">Elige un filtro o busca algo para poder guardarlo.</p>
        </div>
      </div>
    </Transition>

    <div v-if="activeCount" class="filtering">
      <span class="truncate"><span class="muted">Filtrando:</span> {{ summary }}</span>
      <button type="button" class="cell-btn" @click="clearFilters">Quitar</button>
    </div>

    <TransitionGroup v-if="visible.length" name="card" tag="div" class="grid">
      <ProjectCard v-for="p in visible" :key="p.id" :project="p" />
    </TransitionGroup>

    <div v-else-if="loadStatus !== 'pending'" class="empty">
      <p>{{ activeCount || route.query.q ? 'Nada coincide con los filtros.' : 'Todavía no hay proyectos.' }}</p>
      <p class="small">Crea uno con <strong>+</strong> o importa un enlace de MakerWorld.</p>
    </div>
  </div>
</template>

<style scoped>
.head { position: sticky; top: 0; z-index: 3; display: flex; align-items: stretch; min-height: var(--row); border-bottom: 1px solid var(--border); background: var(--surface); }
.filter { position: relative; }
.badge {
  position: absolute;
  top: 0.45rem;
  right: 0.45rem;
  min-width: 1.1rem;
  height: 1.1rem;
  padding: 0 0.25rem;
  border-radius: 999px;
  background: var(--accent);
  color: var(--accent-text);
  font-size: 0.7rem;
  line-height: 1.1rem;
  letter-spacing: 0;
}
.filter.on .badge { background: var(--accent-text); color: var(--accent); }

.search {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0 0.75rem 0 1rem;
}
.head:focus-within .search { box-shadow: inset 0 -2px 0 var(--accent); }
.search-input { flex: 1; min-width: 0; height: 100%; min-height: var(--row); border: 0; background: transparent; outline: none; }

.filters { border-bottom: 1px solid var(--border); background: var(--surface); }
.filter-group { display: grid; gap: 0.5rem; padding: 0.75rem 1rem; }
.filter-group + .filter-group { border-top: 1px solid var(--border); }
.filter-label { color: var(--text-muted); font-size: 0.75rem; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; }
.choices { display: flex; flex-wrap: wrap; gap: 0.4rem; }
.choice {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  min-height: 2.25rem;
  padding: 0 0.7rem;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  font-weight: 600;
  cursor: pointer;
}
.choice[aria-pressed="true"] { border-color: var(--accent); background: var(--accent-soft); color: var(--accent-strong); }
.choice .n { color: var(--text-muted); font-weight: 700; font-size: 0.8rem; }
.dot { width: 0.6rem; height: 0.6rem; border-radius: 50%; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--text) 18%, transparent); }
.saved { display: inline-flex; }
.saved .remove { border-left: 0; padding: 0 0.5rem; color: var(--text-muted); }
.saved.on .remove { border-color: var(--accent); }
.save-form { display: flex; gap: 0.5rem; }

.filtering {
  display: flex;
  align-items: center;
  min-height: 2.75rem;
  padding-left: 1rem;
  border-bottom: 1px solid var(--border);
  background: var(--accent-soft);
  color: var(--accent-strong);
  font-weight: 700;
  font-size: 0.9rem;
}
.filtering > span { flex: 1; min-width: 0; }
.filtering .cell-btn { align-self: stretch; min-width: auto; }

/* Tiles from edge to edge, with a hairline between them (the last line on the right is cut off). */
.panel { overflow-x: clip; }
.grid {
  position: relative;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
  margin-right: -1px;
}
.grid > * { border-right: 1px solid var(--border); border-bottom: 1px solid var(--border); }
@media (max-width: 30rem) { .grid { grid-template-columns: 1fr 1fr; } }
</style>
