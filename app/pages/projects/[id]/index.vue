<script setup lang="ts">
const route = useRoute()
const id = route.params.id as string
const onError = useApiError()
const toast = useToast()

const { data: project, error } = await useFetch(`/api/projects/${id}`)
if (error.value) throw createError({ statusCode: 404, statusMessage: 'Proyecto no encontrado', fatal: true })
const p = computed(() => project.value!)
const update = (next: ProjectDetail) => (project.value = next)

useHead({ title: () => `${p.value.title} · 3tero` })

const confirm = useConfirm()

// Long descriptions start folded so the files stay near
const showAll = ref(false)
const long = computed(() => (p.value.description?.length ?? 0) > 420 || (p.value.description?.split('\n').length ?? 0) > 8)
const sourceHost = computed(() => {
  try { return p.value.sourceUrl ? new URL(p.value.sourceUrl).hostname.replace(/^www\./, '') : null }
  catch { return p.value.sourceUrl }
})

const changingStatus = ref(false)
async function changeStatus(status: ProjectStatus) {
  changingStatus.value = true
  try {
    update(await $fetch<ProjectDetail>(`/api/projects/${id}/status`, { method: 'POST', body: { status } }))
  }
  catch (err) { onError(err) }
  finally { changingStatus.value = false }
}

async function remove() {
  const ok = await confirm.ask({
    title: `¿Borrar «${p.value.title}»?`,
    text: 'Se borran también sus fotos, ficheros e impresiones. No se puede deshacer.',
    action: 'Borrar',
    danger: true,
  })
  if (!ok) return
  try {
    await $fetch(`/api/projects/${id}`, { method: 'DELETE' })
    toast.add({ title: 'Proyecto borrado' })
    await navigateTo('/')
  }
  catch (err) { onError(err) }
}

</script>

<template>
  <div v-if="project" class="detail">
    <div class="layout">
      <!-- Pictures first, with back, edit and delete over them -->
      <div class="hero">
        <ProjectGallery :project="p" @update="update" />
        <NuxtLink to="/" class="over back" aria-label="Volver a Proyectos"><Icon name="arrow-left" :size="22" /></NuxtLink>
        <div class="over-right">
          <NuxtLink :to="`/projects/${id}/edit`" class="over" aria-label="Editar" title="Editar"><Icon name="pencil" /></NuxtLink>
          <button type="button" class="over danger" aria-label="Borrar el proyecto" title="Borrar el proyecto" @click="remove"><Icon name="trash-2" /></button>
        </div>
      </div>

      <div class="side">
        <div class="intro">
          <h1 class="title">{{ p.title }}</h1>
          <div v-if="p.tags.length" class="tags">
            <NuxtLink v-for="t in p.tags" :key="t.id" :to="{ path: '/', query: { tags: t.name } }" class="chip" :style="tagStyle(t.name)">{{ t.name }}</NuxtLink>
          </div>
          <p v-if="p.description" class="description" :class="{ clamped: !showAll && long }">{{ p.description }}</p>
          <button v-if="p.description && long" type="button" class="more" @click="showAll = !showAll">{{ showAll ? 'Ver menos' : 'Ver todo' }}</button>
          <a v-if="p.sourceUrl" :href="p.sourceUrl" target="_blank" rel="noopener" class="source">
            <Icon name="external-link" :size="16" /> {{ sourceHost }}
          </a>
        </div>

        <StatusStepper :status="p.status" :busy="changingStatus" @change="changeStatus" />

        <FilesPanel :project="p" @update="update" />
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Nothing sticks above the rows here: the tabs of the files stick right under the app bar. */
.detail { --head-h: 0px; width: 100%; max-width: 76rem; margin: 0 auto; }
@media (min-width: 49rem) { .detail { border-inline: 1px solid var(--border); background: var(--surface); min-height: calc(100dvh - var(--top-height)); } }
.layout { display: grid; }
.hero { position: relative; border-bottom: 1px solid var(--border); }
@media (min-width: 60rem) {
  .layout { grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); align-items: start; }
  .hero { position: sticky; top: var(--top-height); border-right: 1px solid var(--border); }
}
.over {
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  border: 0;
  background: rgb(15 20 30 / 0.55);
  color: #fff;
  text-decoration: none;
  cursor: pointer;
}
.over:hover { background: rgb(15 20 30 / 0.75); }
.over.danger { color: #fdba74; }
.back { position: absolute; top: 0; left: 0; }
.over-right { position: absolute; top: 0; right: 0; display: flex; gap: 1px; }
.intro { display: grid; gap: 0.5rem; padding: 1rem; border-bottom: 1px solid var(--border); background: var(--surface); }
.title { font-size: 1.4rem; font-weight: 800; line-height: 1.2; overflow-wrap: anywhere; }
.tags { display: flex; flex-wrap: wrap; gap: 0.25rem; }
.tags .chip { padding: 0 0.4rem; font-size: 0.7rem; }
.tags .chip:hover { filter: brightness(0.96); }
.description { margin: 0.25rem 0 0; white-space: pre-line; line-height: 1.55; overflow-wrap: anywhere; }
.description.clamped { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 6; line-clamp: 6; overflow: hidden; }
.more { justify-self: start; padding: 0; border: 0; background: none; color: var(--accent); font-weight: 700; cursor: pointer; }
.source { display: inline-flex; align-items: center; gap: 0.35rem; justify-self: start; color: var(--accent); font-size: 0.9rem; font-weight: 600; text-decoration: none; }
.source:hover { text-decoration: underline; }
</style>
