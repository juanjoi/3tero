<script setup lang="ts">
const { data: storage } = await useFetch('/api/settings/storage', { key: 'storage' })
const pct = computed(() => (storage.value ? Math.min(100, (storage.value.usedBytes / storage.value.quotaBytes) * 100) : 0))
const toast = useToast()
const onError = useApiError()

// Filament prices (€/kg): the cost of every file and print comes from them
const { data: prices } = await useFetch('/api/settings/prices', { key: 'prices' })
const priceState = reactive({ PLA: prices.value?.PLA ?? 20, PETG: prices.value?.PETG ?? 20 })
const pricesDirty = computed(() => !!prices.value && (priceState.PLA !== prices.value.PLA || priceState.PETG !== prices.value.PETG))
const savingPrices = ref(false)
async function savePrices() {
  savingPrices.value = true
  try {
    prices.value = await $fetch<FilamentPrices>('/api/settings/prices', { method: 'PUT', body: { ...priceState } })
    toast.add({ title: 'Precios guardados' })
    await refreshNuxtData()
  }
  catch (err) { onError(err, 'No se pudieron guardar los precios') }
  finally { savingPrices.value = false }
}

// Bookmarklet: built on the client, with the origin the user actually browses (proxy, VPN…)
const bookmarklet = ref('')
onMounted(() => { bookmarklet.value = makerWorldBookmarklet(location.origin) })
async function copyBookmarklet() {
  try {
    await navigator.clipboard.writeText(bookmarklet.value)
    toast.add({ title: 'Código copiado' })
  }
  catch {
    toast.add({ title: 'No se pudo copiar', description: 'Selecciona el código y cópialo a mano.', color: 'warning' })
  }
}

useHead({ title: 'Ajustes · 3tero' })
const storageLevel = computed(() => (pct.value > 90 ? 'danger' : pct.value > 75 ? 'warn' : ''))
</script>

<template>
  <div class="page">
    <div class="section-row head">
      <NuxtLink to="/" class="cell-btn" aria-label="Volver"><Icon name="arrow-left" :size="22" /></NuxtLink>
      <h1 class="section-name">Ajustes</h1>
    </div>

    <div class="section-row"><h2 class="section-name">Precio del filamento</h2></div>
    <form class="form" @submit.prevent="savePrices">
      <p class="note">Euros por kilo. Con ellos se calcula el coste de cada fichero e impresión.</p>
      <div class="field-pair">
        <label class="field">
          <span class="label">PLA</span>
          <span class="euro"><input v-model.number="priceState.PLA" type="number" min="0" max="1000" step="0.01" inputmode="decimal" class="input"><span class="muted">€/kg</span></span>
        </label>
        <label class="field">
          <span class="label">PETG</span>
          <span class="euro"><input v-model.number="priceState.PETG" type="number" min="0" max="1000" step="0.01" inputmode="decimal" class="input"><span class="muted">€/kg</span></span>
        </label>
      </div>
      <div class="form-actions">
        <button type="submit" class="btn btn-primary" :disabled="savingPrices || !pricesDirty"><span v-if="savingPrices" class="spinner" />Guardar</button>
      </div>
    </form>

    <template v-if="storage">
      <div class="section-row"><h2 class="section-name">Almacenamiento</h2></div>
      <div class="storage">
        <div class="progress" :class="storageLevel"><span :style="{ width: `${pct}%` }" /></div>
        <p>{{ formatBytes(storage.usedBytes) }} de {{ formatBytes(storage.quotaBytes) }}</p>
        <ul>
          <li>Máx. por modelo: {{ formatBytes(storage.maxModelBytes) }}</li>
          <li>Máx. por imagen: {{ formatBytes(storage.maxImageBytes) }}</li>
          <li>Ficheros por proyecto: {{ storage.maxFilesPerProject }}</li>
          <li>Imágenes por proyecto: {{ storage.maxImagesPerProject }}</li>
        </ul>
      </div>
    </template>

    <div id="marcador" class="section-row"><h2 class="section-name">Marcador para importar de MakerWorld</h2></div>
    <div class="bookmark">
      <p class="muted">
        MakerWorld no deja que el servidor lea los modelos. Este marcador los lee con tu navegador,
        en la página del modelo, y los trae a 3tero para revisarlos.
      </p>
      <h3>Ordenador</h3>
      <p class="muted">Arrastra este botón a la barra de marcadores:</p>
      <a v-if="bookmarklet" :href="bookmarklet" class="btn btn-primary drag" @click.prevent>3tero</a>
      <h3>Móvil o tablet (Chrome)</h3>
      <ol class="muted">
        <li>Copia el código del marcador.</li>
        <li>Guarda cualquier página como marcador; edítalo, llámalo «3tero» y pega el código como dirección (URL).</li>
        <li>En la página de un modelo de MakerWorld, escribe «3tero» en la barra de direcciones y toca el marcador (el que tiene la estrella).</li>
      </ol>
      <textarea :value="bookmarklet" readonly rows="2" class="textarea mono" aria-label="Código del marcador" @focus="($event.target as HTMLTextAreaElement).select()" />
      <button type="button" class="btn copy" :disabled="!bookmarklet" @click="copyBookmarklet"><Icon name="copy" :size="18" /> Copiar código</button>
    </div>
  </div>
</template>

<style scoped>
.head { position: sticky; top: var(--top-height); z-index: 5; }
.euro { display: flex; align-items: center; gap: 0.4rem; }
.euro .input { width: 7rem; }
.storage, .bookmark { display: grid; gap: 0.5rem; padding: 1rem; border-bottom: 1px solid var(--border); background: var(--surface); }
.storage p, .bookmark p { margin: 0; }
.storage ul { display: grid; grid-template-columns: 1fr 1fr; gap: 0.25rem 1rem; margin: 0.25rem 0 0; padding: 0; list-style: none; color: var(--text-muted); font-size: 0.9rem; }
.progress.warn > span { background: var(--warn-fg); }
.progress.danger > span { background: var(--danger); }
.bookmark h3 { margin: 0.5rem 0 0; font-size: 0.95rem; }
.bookmark ol { margin: 0; padding-left: 1.25rem; display: grid; gap: 0.25rem; font-size: 0.9rem; }
.drag { justify-self: start; cursor: grab; }
.copy { justify-self: start; }
.mono { font-family: ui-monospace, monospace; font-size: 0.8rem; }
#marcador { scroll-margin-top: var(--top-height); }
</style>
