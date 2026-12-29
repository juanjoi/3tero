<script setup lang="ts">
/** Filamentos: the spools there are at home, as a grid. Not linked to projects. */
const onError = useApiError()
const confirm = useConfirm()
const { data: filaments, refresh } = await useFetch('/api/filaments', { key: 'filaments' })

// Editing in place: 'new', a filament id, or null
const editing = ref<string | null>(null)

async function remove(f: Filament) {
  if (!await confirm.ask({ title: `¿Borrar ${f.type} ${f.colorName}?`, action: 'Borrar', danger: true })) return
  try {
    await $fetch(`/api/filaments/${f.id}`, { method: 'DELETE' })
    editing.value = null
    await refresh()
  }
  catch (err) { onError(err) }
}
async function saved() {
  editing.value = null
  await refresh()
}
</script>

<template>
  <div class="panel">
    <div class="grid">
      <template v-for="f in filaments" :key="f.id">
        <FilamentForm v-if="editing === f.id" :filament="f" @saved="saved" @cancel="editing = null" />
        <div v-else class="tile">
          <button type="button" class="tile-main" :aria-label="`Editar ${f.type} ${f.colorName}`" @click="editing = f.id">
            <span class="spool" :style="{ background: f.colorHex }" />
            <span class="text">
              <span class="name">{{ f.colorName }}</span>
              <span class="sub">{{ f.type }}<template v-if="f.brand"> · {{ f.brand }}</template></span>
            </span>
          </button>
          <button type="button" class="tile-del" :aria-label="`Borrar ${f.type} ${f.colorName}`" @click="remove(f)">
            <Icon name="trash-2" :size="18" />
          </button>
        </div>
      </template>
      <FilamentForm v-if="editing === 'new'" @saved="saved" @cancel="editing = null" />
      <button v-else type="button" class="tile add" @click="editing = 'new'">
        <Icon name="plus" :size="22" /> Añadir filamento
      </button>
    </div>
  </div>
</template>

<style scoped>
.panel { overflow-x: clip; }
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
  margin-right: -1px;
}
.grid > * { border-right: 1px solid var(--border); border-bottom: 1px solid var(--border); }
.tile { display: flex; min-height: 4rem; background: var(--surface); }
.tile-main {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.6rem 0.5rem 0.6rem 1rem;
  border: 0;
  background: none;
  color: var(--text);
  text-align: left;
  cursor: pointer;
}
.tile-main:hover { background: color-mix(in srgb, var(--surface-2) 45%, var(--surface)); }
.spool {
  flex: none;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 50%;
  box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.2), inset 0 0 0 0.6rem rgb(255 255 255 / 0.12);
}
.text { min-width: 0; display: grid; }
.name { font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sub { color: var(--text-muted); font-size: 0.85rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tile-del {
  flex: none;
  display: grid;
  place-items: center;
  width: 3rem;
  border: 0;
  background: none;
  color: var(--text-muted);
  cursor: pointer;
}
.add { align-items: center; justify-content: center; gap: 0.5rem; border: 0; border-right: 1px solid var(--border); border-bottom: 1px solid var(--border); color: var(--accent); font-weight: 700; cursor: pointer; }
.add:hover { background: var(--surface-2); }
.tile-del:hover { color: var(--danger); background: color-mix(in srgb, var(--danger) 8%, transparent); }
</style>
