<script setup lang="ts">
const onError = useApiError()
const route = useRoute()
// Pre-filled when coming from a failed import (?sourceUrl=…)
const initial = computed(() => (route.query.sourceUrl ? { sourceUrl: String(route.query.sourceUrl) } : undefined))

async function create(data: ProjectCreateInput) {
  try {
    const project = await $fetch('/api/projects', { method: 'POST', body: data })
    await navigateTo(`/projects/${project.id}`, { replace: true })
  }
  catch (err) {
    onError(err, 'No se pudo crear el proyecto')
  }
}
</script>

<template>
  <div class="page">
    <div class="section-row head">
      <button type="button" class="cell-btn" aria-label="Volver" @click="$router.back()"><Icon name="arrow-left" :size="22" /></button>
      <h1 class="section-name">Nuevo proyecto</h1>
    </div>
    <NuxtLink v-if="!initial" to="/import" class="row import">
      <Icon name="link" class="accent" />
      <span class="grow"><b>¿Es de MakerWorld?</b> Pega el enlace y se rellena solo.</span>
      <Icon name="chevron-right" :size="18" class="muted" />
    </NuxtLink>
    <ProjectForm :initial="initial" submit-label="Crear proyecto" show-status @submit="create" />
  </div>
</template>

<style scoped>
.head { position: sticky; top: var(--top-height); z-index: 5; }
.import { color: var(--text); text-decoration: none; background: var(--accent-soft); }
.import:hover { filter: brightness(0.98); }
.accent { color: var(--accent); }
</style>
