<script setup lang="ts">
// Import from a link: paste it or share it from Android (PWA share target → /import?url=…&text=…).
// Step 1 previews the page once (server side), step 2 saves the reviewed draft.
// When the platform challenges our server, the data comes from the user's browser (ADR 0007):
// the bookmarklet opens /import#link=…&d=<gzip+base64url JSON> (&j= uncompressed; ?link=…&error=… on
// failure), or the user pastes it.
import type { FetchError } from 'ofetch'

const route = useRoute()
const toast = useToast()
const onError = useApiError()
const printer = useRuntimeConfig().public.printerModel

useHead({ title: 'Importar · 3tero' })

// Android may put the link in `url` or inside `text`
const shared = [route.query.url, route.query.text, route.query.title]
  .map(v => String(v ?? '').match(/https?:\/\/\S+/)?.[0])
  .find(Boolean) ?? ''
const link = ref(shared || String(route.query.link ?? ''))
const q = (k: string) => (typeof route.query[k] === 'string' ? route.query[k] as string : '')

type Failure = { code: string, message: string, url?: string, rawDataUrl?: string | null }
const loading = ref(false)
const failure = ref<Failure | null>(q('error') ? { code: 'browser', message: q('error'), url: q('link'), rawDataUrl: q('raw') || null } : null)
const pasted = ref('')
const preview = ref<ImportPreview | null>(null)

const form = reactive({
  title: '',
  description: '',
  tags: [] as string[],
  profileId: null as string | null,
  images: [] as string[],
})

function load() {
  if (link.value.trim()) request({ url: link.value })
}
function loadPasted() {
  if (pasted.value.trim()) request({ url: failure.value?.url || link.value, payload: pasted.value.trim() })
}

// Translation of the reviewed texts with the self-hosted LibreTranslate (ADR 0008); the original can be restored
const original = ref<{ title: string, description: string, tags: string[] } | null>(null)
const translating = ref(false)
async function translate() {
  translating.value = true
  try {
    const res = await $fetch('/api/translate', { method: 'POST', body: { title: form.title, description: form.description, tags: form.tags } })
    original.value = { title: form.title, description: form.description, tags: [...form.tags] }
    form.title = res.title || form.title
    form.description = res.description
    form.tags = [...new Set(res.tags.map(t => t.trim().toLowerCase().slice(0, 40)).filter(Boolean))]
  }
  catch (err) {
    onError(err, 'No se pudo traducir')
  }
  finally {
    translating.value = false
  }
}
function restoreOriginal() {
  if (!original.value) return
  Object.assign(form, { ...original.value, tags: [...original.value.tags] })
  original.value = null
}

async function request(body: { url: string, payload?: string }) {
  original.value = null
  loading.value = true
  failure.value = null
  preview.value = null
  try {
    const res = await $fetch('/api/import/preview', { method: 'POST', body })
    pasted.value = ''
    if (res.draft.sourceUrl) link.value = res.draft.sourceUrl
    preview.value = res
    const d = res.draft
    Object.assign(form, {
      title: d.title,
      description: d.description ?? '',
      tags: [...d.tags],
      profileId: d.selectedProfileId,
      images: [...d.images],
    })
  }
  catch (err) {
    const e = err as FetchError
    failure.value = {
      code: e.data?.data?.code ?? 'network',
      message: e.data?.statusMessage ?? 'No se pudo cargar el enlace',
      url: e.data?.data?.url,
      rawDataUrl: e.data?.data?.rawDataUrl,
    }
  }
  finally {
    loading.value = false
  }
}

onMounted(async () => {
  // Bookmarklet data travels in the fragment: decode it, then drop it from the address bar
  const fragment = new URLSearchParams(location.hash.slice(1))
  const data = fragment.get('d') ?? fragment.get('j') // j: browser without CompressionStream
  if (data) {
    const from = fragment.get('link') ?? ''
    history.replaceState(history.state, '', location.pathname)
    link.value = from
    try {
      await request({ url: from, payload: await decodeBookmarkletData(data, fragment.has('d')) })
    }
    catch {
      failure.value = { code: 'browser', message: 'Los datos del marcador han llegado incompletos', url: from, rawDataUrl: fragment.get('raw') }
    }
  }
  else if (shared) load()
})

// The server can't read the model: offer the bookmarklet and "pegar datos"
const browserHelp = computed(() => !!failure.value?.rawDataUrl && ['blocked', 'unavailable', 'browser', 'bad-payload'].includes(failure.value.code))

const draft = computed(() => preview.value?.draft ?? null)
const thumb = (url: string) => (url.includes('bblmw.com') ? `${url.split('?')[0]}?x-oss-process=image/resize,w_400/format,webp` : url)
function toggleImage(url: string) {
  const i = form.images.indexOf(url)
  if (i >= 0) form.images.splice(i, 1)
  else form.images.push(url)
}
// Keep the original order of selected images (first selected = cover)
const orderedImages = computed(() => (draft.value?.images ?? []).filter(u => form.images.includes(u)))

const failureHint = computed(() => {
  if (failure.value?.code === 'blocked') return 'MakerWorld pide una verificación al servidor y no se intenta saltar. Impórtalo desde tu navegador o créalo a mano.'
  if (failure.value?.code === 'unavailable') return 'Puede ser algo pasajero. Si sigue pasando, impórtalo desde tu navegador o créalo a mano.'
  return null
})

const saving = ref(false)
async function save() {
  if (!draft.value || !form.title.trim()) return
  saving.value = true
  try {
    const res = await $fetch.raw<ProjectDetail>('/api/import', {
      method: 'POST',
      body: {
        importer: draft.value.importer,
        externalId: draft.value.externalId,
        title: form.title,
        description: form.description,
        tags: form.tags,
        profileId: form.profileId,
        images: orderedImages.value,
      },
    })
    const failed = Number(res.headers.get('x-failed-images') ?? 0)
    toast.add({
      title: 'Proyecto importado',
      description: failed ? `${failed} foto${failed > 1 ? 's' : ''} no se pudo descargar` : 'Descarga el 3MF desde MakerWorld y súbelo en «Ficheros».',
    })
    await navigateTo(`/projects/${res._data!.id}`, { replace: true })
  }
  catch (err) {
    onError(err, 'No se pudo importar')
  }
  finally {
    saving.value = false
  }
}

</script>

<template>
  <div class="page">
    <div class="section-row head">
      <NuxtLink to="/" class="cell-btn" aria-label="Volver"><Icon name="arrow-left" :size="22" /></NuxtLink>
      <h1 class="section-name">Importar proyecto</h1>
    </div>

    <form class="link-row" @submit.prevent="load">
      <Icon name="link" class="muted" />
      <input v-model="link" class="link-input" type="url" placeholder="Pega el enlace de MakerWorld" :disabled="loading" aria-label="Enlace">
      <button type="submit" class="cell-btn load" :disabled="loading || !link.trim()">
        <span v-if="loading" class="spinner" /><template v-else>Cargar</template>
      </button>
    </form>
    <p v-if="!draft && !failure && !loading" class="intro muted small">
      También puedes compartir un modelo desde la app de MakerWorld o desde Chrome y elegir 3tero,
      o usar el marcador «3tero» en la página del modelo.
    </p>

    <!-- Loading skeleton -->
    <div v-if="loading" class="skeleton" aria-busy="true">
      <div class="sk-photos"><span v-for="i in 3" :key="i" /></div>
      <span class="sk-line" />
      <span class="sk-line tall" />
    </div>

    <!-- Failure: never retry automatically, offer manual entry -->
    <div v-if="failure" class="alert" :class="{ neutral: failure.code === 'unsupported' }">
      <Icon :name="failure.code === 'unsupported' ? 'globe' : 'circle-alert'" />
      <div class="grow">
        <strong>{{ failure.message }}</strong>
        <p v-if="failureHint">{{ failureHint }}</p>
      </div>
      <NuxtLink :to="{ path: '/projects/new', query: failure.url ? { sourceUrl: failure.url } : {} }" class="btn">
        <Icon name="pencil" :size="18" /> Crear a mano
      </NuxtLink>
    </div>

    <!-- Import with the user's browser (ADR 0007): bookmarklet or pasted data -->
    <section v-if="failure && browserHelp" class="browser">
      <div class="section-row"><h2 class="section-name">Importar desde tu navegador</h2></div>
      <div class="browser-body">
        <p>
          Abre el modelo en MakerWorld y usa el marcador «3tero»
          (<NuxtLink to="/settings#marcador">cómo instalarlo</NuxtLink>). O pega los datos a mano:
        </p>
        <ol>
          <li>Abre <a :href="failure.rawDataUrl!" target="_blank" rel="noopener">los datos del modelo</a> (verás mucho texto).</li>
          <li>Selecciona todo el texto y cópialo.</li>
          <li>Pégalo aquí:</li>
        </ol>
        <textarea v-model="pasted" class="textarea" rows="3" placeholder="Pega aquí el texto copiado" :disabled="loading" />
        <button type="button" class="btn btn-primary" :disabled="loading || !pasted.trim()" @click="loadPasted">
          <span v-if="loading" class="spinner" /><Icon v-else name="clipboard-paste" :size="18" /> Usar estos datos
        </button>
      </div>
    </section>

    <Transition name="expand">
      <div v-if="draft" class="draft">
        <div v-if="preview?.existingProjectIds.length" class="alert">
          <Icon name="copy" />
          <div class="grow">
            <strong>Ya lo importaste antes</strong>
            <p>Puedes abrir el proyecto existente o importarlo otra vez.</p>
          </div>
          <NuxtLink :to="`/projects/${preview.existingProjectIds[0]}`" class="btn">Abrir</NuxtLink>
        </div>

        <!-- Photos: tap to include / exclude -->
        <template v-if="draft.images.length">
          <div class="section-row">
            <h2 class="section-name">Fotos <span class="count">{{ form.images.length }} de {{ draft.images.length }}</span></h2>
            <span class="side-note">la primera será la portada</span>
          </div>
          <div class="photos">
            <button
              v-for="url in draft.images"
              :key="url"
              type="button"
              class="photo"
              :class="{ off: !form.images.includes(url) }"
              :aria-pressed="form.images.includes(url)"
              :aria-label="form.images.includes(url) ? 'Quitar foto' : 'Incluir foto'"
              @click="toggleImage(url)"
            >
              <img :src="thumb(url)" alt="" referrerpolicy="no-referrer" loading="lazy">
              <span class="badge">
                <template v-if="form.images.includes(url)">{{ orderedImages.indexOf(url) + 1 }}</template>
                <Icon v-else name="plus" :size="14" />
              </span>
            </button>
          </div>
        </template>

        <div class="section-row"><h2 class="section-name">Datos</h2></div>
        <div class="form">
          <div v-if="preview?.canTranslate" class="row translate">
            <button v-if="!original" type="button" class="btn" :disabled="translating" @click="translate">
              <span v-if="translating" class="spinner" /><Icon v-else name="languages" :size="18" /> Traducir al español
            </button>
            <button v-else type="button" class="btn" @click="restoreOriginal"><Icon name="undo-2" :size="18" /> Ver original</button>
            <span class="row-sub">{{ original ? 'Traducción automática: revísala antes de guardar' : translating ? 'Traduciendo… puede tardar hasta un minuto' : 'Título, descripción y etiquetas' }}</span>
          </div>
          <label class="field">
            <span class="label">Título</span>
            <input v-model="form.title" class="input title" required maxlength="200">
            <a :href="draft.sourceUrl" target="_blank" rel="noopener" class="help">ver en MakerWorld</a>
          </label>
          <div class="field">
            <span class="label">Etiquetas</span>
            <TagsInput v-model="form.tags" />
            <span class="help">Vienen de MakerWorld: quita las que sobren</span>
          </div>
        </div>

        <div class="section-row"><h2 class="section-name">Perfil de impresión</h2></div>
        <template v-if="draft.profiles.length">
          <p class="note">Sus gramos, tiempo y colores sirven de estimación hasta que subas el 3MF.</p>
          <ProfilePicker v-model="form.profileId" :profiles="draft.profiles" :printer="printer" />
        </template>
        <p v-else class="note">
          Este modelo no tiene perfil para la {{ printer }}: se importa sin perfil. Cuando lo lamines
          para tu impresora, sube el 3MF en «Ficheros» y de ahí saldrán los gramos y el tiempo.
        </p>

        <div class="section-row"><h2 class="section-name">Descripción</h2></div>
        <div class="form">
          <label class="field">
            <span class="label">Descripción</span>
            <textarea v-model="form.description" class="textarea" rows="6" />
          </label>
        </div>

        <p class="note">
          <Icon name="info" :size="16" />
          MakerWorld pide iniciar sesión para descargar los ficheros. Descarga el 3MF desde su web o app y súbelo después en la pestaña «Ficheros».
        </p>

        <!-- Sticky save bar -->
        <div class="save-bar">
          <button type="button" class="btn btn-primary btn-block" :disabled="saving || !form.title.trim()" @click="save">
            <span v-if="saving" class="spinner" /><Icon v-else name="download" :size="18" /> Importar proyecto
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.head { position: sticky; top: var(--top-height); z-index: 5; }
.link-row { display: flex; align-items: stretch; min-height: var(--row); border-bottom: 1px solid var(--border); background: var(--surface); }
.link-row > .icon, .link-row > svg { align-self: center; margin-left: 1rem; }
.link-input { flex: 1; min-width: 0; padding: 0 0.75rem; border: 0; background: none; font-size: 1rem; outline: none; }
.link-row:focus-within { box-shadow: inset 0 -2px 0 var(--accent); }
.load { width: auto; padding: 0 1rem; font-weight: 800; color: var(--accent); }
.intro { margin: 0; padding: 0.75rem 1rem; }
.skeleton { display: grid; gap: 0.75rem; padding: 1rem; }
.sk-photos { display: flex; gap: 0.5rem; }
.sk-photos span, .sk-line { background: var(--surface-2); animation: pulse 1.2s ease-in-out infinite; }
.sk-photos span { width: 7rem; height: 7rem; }
.sk-line { height: 2.5rem; }
.sk-line.tall { height: 6rem; }
@keyframes pulse { 50% { opacity: 0.5; } }
.alert { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 0.75rem; padding: 0.85rem 1rem; border-bottom: 1px solid var(--border); background: var(--warn-bg); color: var(--warn-fg); }
.alert.neutral { background: var(--surface-2); color: var(--text); }
.alert p { margin: 0.25rem 0 0; font-size: 0.9rem; }
.alert .grow { flex: 1; min-width: 12rem; }
.browser-body { display: grid; gap: 0.75rem; padding: 1rem; border-bottom: 1px solid var(--border); background: var(--surface); }
.browser-body p, .browser-body ol { margin: 0; color: var(--text-muted); font-size: 0.9rem; }
.browser-body ol { padding-left: 1.25rem; }
.browser-body a { color: var(--accent); }
.browser-body .btn { justify-self: start; }
.side-note { align-self: center; padding: 0 1rem; color: var(--text-muted); font-size: 0.8rem; }
.photos { display: flex; gap: 1px; overflow-x: auto; scroll-snap-type: x mandatory; border-bottom: 1px solid var(--border); background: var(--border); }
.photo { position: relative; flex: none; width: 7rem; height: 7rem; padding: 0; border: 0; background: var(--surface); scroll-snap-align: start; cursor: pointer; }
.photo img { width: 100%; height: 100%; object-fit: cover; display: block; transition: opacity 0.15s ease; }
.photo.off img { opacity: 0.35; }
.badge { position: absolute; top: 0; right: 0; display: grid; place-items: center; width: 1.6rem; height: 1.6rem; background: var(--accent); color: var(--accent-text); font-size: 0.8rem; font-weight: 800; }
.photo.off .badge { background: color-mix(in srgb, var(--surface) 85%, transparent); color: var(--text-muted); }
.translate { gap: 0.75rem; flex-wrap: wrap; }
.title { font-size: 1.1rem; font-weight: 700; }
.help { color: var(--accent); }
.note { display: flex; gap: 0.5rem; align-items: flex-start; }
.save-bar {
  position: sticky;
  bottom: 0;
  z-index: 5;
  padding: 0.75rem 1rem calc(0.75rem + env(safe-area-inset-bottom));
  border-top: 1px solid var(--border);
  background: color-mix(in srgb, var(--surface) 94%, transparent);
  backdrop-filter: blur(8px);
}
</style>
