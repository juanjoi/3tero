<script setup lang="ts">
// Print queue: what to print next, in order, each with the 3MF to print.
// Reordering with arrows (touch friendly, no drag & drop); "Imprimir" opens the print log page
// pre-filled, and a successful print uses up a copy.
const onError = useApiError()
const confirm = useConfirm()

const { data: queue } = await useFetch('/api/queue', { key: 'queue' })
const items = computed(() => queue.value?.items ?? [])
type Item = PrintQueueItem

const busy = ref<string | null>(null)
async function run(item: Item, request: () => Promise<PrintQueueData>) {
  busy.value = item.id
  try {
    queue.value = await request()
  }
  catch (err) { onError(err) }
  finally { busy.value = null }
}
const move = (item: Item, position: number) =>
  run(item, () => $fetch<PrintQueueData>(`/api/queue/${item.id}/move`, { method: 'POST', body: { position } }))
const patch = (item: Item, body: { fileId?: string, copies?: number }) =>
  run(item, () => $fetch<PrintQueueData>(`/api/queue/${item.id}`, { method: 'PATCH', body }))
async function remove(item: Item) {
  if (!await confirm.ask({ title: `¿Quitar «${item.project.title}» de la cola?`, action: 'Quitar', danger: true })) return
  await run(item, () => $fetch<PrintQueueData>(`/api/queue/${item.id}`, { method: 'DELETE' }))
}

function facts(item: Item) {
  const c = item.config
  return [
    c.plates ? `${c.plates} placa${c.plates > 1 ? 's' : ''}` : null,
    c.minutes ? formatMinutes(c.minutes) : null,
    c.grams ? `${Math.round(c.grams)} g` : null,
    c.cost ? formatEuro(c.cost) : null,
  ].filter(Boolean).join(' · ')
}

function printLink(item: Item) {
  return { path: `/projects/${item.project.id}/print`, query: { queue: item.id, file: item.fileId } }
}
</script>

<template>
  <div class="panel">
    <div class="section-row">
      <div class="section-name"><h2>Cola de impresión</h2><span class="count">{{ items.length }}</span></div>
    </div>
    <p v-if="items.length && queue" class="note totals">
      {{ queue.totals.copies }} impresi{{ queue.totals.copies === 1 ? 'ón' : 'ones' }}
      <template v-if="queue.totals.minutes"> · {{ formatMinutes(queue.totals.minutes) }}</template>
      <template v-if="queue.totals.grams"> · {{ queue.totals.grams }} g</template>
      <template v-if="queue.totals.cost"> · {{ formatEuro(queue.totals.cost) }}</template>
      <template v-if="queue.totals.unknown"> (sin contar {{ queue.totals.unknown }} sin datos)</template>
    </p>

    <div v-if="!items.length" class="empty">
      <p>La cola está vacía.</p>
      <p class="small">Añade lo que esté listo para imprimir desde la ficha de un proyecto.</p>
    </div>

    <TransitionGroup v-else name="card" tag="ol" class="list">
      <li v-for="(item, index) in items" :key="item.id" class="item" :class="{ busy: busy === item.id }">
        <div class="main">
          <span class="pos" :class="{ first: index === 0 }" :aria-label="`Posición ${index + 1}`">{{ index + 1 }}</span>
          <NuxtLink :to="`/projects/${item.project.id}`" class="thumb" :aria-label="item.project.title">
            <SafeImg :src="item.project.coverUrl" size="sm" />
          </NuxtLink>
          <div class="info">
            <NuxtLink :to="`/projects/${item.project.id}`" class="row-title link">{{ item.project.title }}</NuxtLink>
            <span class="line">
              <StatusBadge :status="item.project.status" />
              <span class="truncate"><Icon name="file-box" :size="15" /> {{ item.config.name }}</span>
            </span>
            <span v-if="facts(item)" class="line muted small">
              {{ facts(item) }}
              <ColorSwatches :colors="item.config.filaments.map(f => f.colorHex)" />
            </span>
            <span v-if="!item.config.sliced" class="warn">Este 3MF no está laminado.</span>
            <span v-if="item.config.fitsPrinter === false" class="warn">No cabe en la impresora.</span>
          </div>
        </div>

        <label v-if="item.files.length > 1" class="file-row">
          <span class="visually-hidden">3MF que se imprime</span>
          <Icon name="file-box" :size="18" class="muted" />
          <select
            class="file-select"
            :value="item.fileId"
            :disabled="!!busy"
            @change="patch(item, { fileId: ($event.target as HTMLSelectElement).value })"
          >
            <option v-for="f in item.files" :key="f.id" :value="f.id">{{ f.sliced ? f.name : `${f.name} (sin laminar)` }}</option>
          </select>
        </label>

        <div class="actions">
          <NuxtLink :to="printLink(item)" class="act primary"><Icon name="printer" :size="18" /> Imprimir</NuxtLink>
          <a :href="item.config.downloadUrl" download class="act" aria-label="Descargar el 3MF" title="Descargar el 3MF">
            <Icon name="download" :size="18" />
          </a>
          <span class="copies" role="group" aria-label="Copias">
            <button type="button" class="act" aria-label="Una copia menos" :disabled="item.copies <= 1 || !!busy" @click="patch(item, { copies: item.copies - 1 })">
              <Icon name="minus" :size="18" />
            </button>
            <span class="n">×{{ item.copies }}</span>
            <button type="button" class="act" aria-label="Una copia más" :disabled="item.copies >= 99 || !!busy" @click="patch(item, { copies: item.copies + 1 })">
              <Icon name="plus" :size="18" />
            </button>
          </span>
          <span class="spacer" />
          <button type="button" class="act" aria-label="Subir" :disabled="index === 0 || !!busy" @click="move(item, index - 1)">
            <Icon name="chevron-up" :size="20" />
          </button>
          <button type="button" class="act" aria-label="Bajar" :disabled="index === items.length - 1 || !!busy" @click="move(item, index + 1)">
            <Icon name="chevron-down" :size="20" />
          </button>
          <button type="button" class="act danger" aria-label="Quitar de la cola" :disabled="!!busy" @click="remove(item)">
            <Icon name="x" :size="20" />
          </button>
        </div>
      </li>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.panel { max-width: 48rem; margin: 0 auto; }
@media (min-width: 49rem) { .panel { border-inline: 1px solid var(--border); background: var(--surface); min-height: 100%; } }
.totals { font-weight: 600; color: var(--text); }
.list { position: relative; list-style: none; margin: 0; padding: 0; }
.item { border-bottom: 1px solid var(--border); background: var(--surface); transition: opacity 0.2s ease; }
.item.busy { opacity: 0.6; }
.main { display: flex; gap: 0.75rem; padding: 0.75rem 1rem 0.6rem 0; }
.pos {
  flex: none;
  display: grid;
  place-items: center;
  width: 2.5rem;
  color: var(--text-muted);
  font-weight: 800;
}
.pos.first { color: var(--accent); }
.thumb { flex: none; width: 4.5rem; height: 4.5rem; overflow: hidden; background: var(--surface-2); }
.thumb img { width: 100%; height: 100%; object-fit: cover; }
.info { flex: 1; min-width: 0; display: grid; gap: 0.25rem; align-content: start; }
.link { color: var(--text); text-decoration: none; }
.link:hover { text-decoration: underline; }
.line { display: flex; align-items: center; gap: 0.5rem; min-width: 0; font-size: 0.9rem; }
.warn { color: var(--danger); font-size: 0.85rem; font-weight: 600; }

.file-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.75rem;
  padding: 0 0.75rem 0 1rem;
  border-top: 1px solid var(--border);
}
.file-select { flex: 1; min-width: 0; min-height: 2.75rem; border: 0; background: transparent; cursor: pointer; }

.actions { display: flex; align-items: stretch; min-height: 3rem; border-top: 1px solid var(--border); }
.act {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  min-width: 3rem;
  padding: 0 0.6rem;
  border: 0;
  border-right: 1px solid var(--border);
  background: none;
  color: var(--text-muted);
  font-weight: 800;
  text-decoration: none;
  cursor: pointer;
}
.act:hover:not(:disabled) { background: var(--surface-2); color: var(--text); }
.act:disabled { opacity: 0.35; cursor: default; }
.act.primary { padding: 0 1rem; background: var(--accent); color: var(--accent-text); }
.act.primary:hover { background: var(--accent); filter: brightness(1.06); color: var(--accent-text); }
.act.danger:hover:not(:disabled) { color: var(--danger); }
.copies { display: inline-flex; align-items: stretch; }
.copies .n { display: grid; place-items: center; min-width: 2.5rem; border-right: 1px solid var(--border); font-weight: 800; }
.spacer { flex: 1; border-right: 1px solid var(--border); }
.actions > :last-child { border-right: 0; }
</style>
