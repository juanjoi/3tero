<script setup lang="ts">
const route = useRoute()
const id = route.params.id as string
const onError = useApiError()
const { data: project, error } = await useFetch(`/api/projects/${id}`)
if (error.value) throw createError({ statusCode: 404, statusMessage: 'Proyecto no encontrado', fatal: true })

const initial = computed<Partial<ProjectCreateInput>>(() => ({
  title: project.value!.title,
  description: project.value!.description ?? '',
  status: project.value!.status,
  tags: project.value!.tags.map(t => t.name),
  sourceUrl: project.value!.sourceUrl ?? '',
}))

async function save({ status: _status, ...data }: ProjectCreateInput) {
  try {
    await $fetch(`/api/projects/${id}`, { method: 'PATCH', body: data })
    await navigateTo(`/projects/${id}`, { replace: true })
  }
  catch (err) {
    onError(err, 'No se pudo guardar')
  }
}
</script>

<template>
  <div class="page">
    <div class="section-row head">
      <button type="button" class="cell-btn" aria-label="Volver" @click="$router.back()"><Icon name="arrow-left" :size="22" /></button>
      <h1 class="section-name">Editar proyecto</h1>
    </div>
    <ProjectForm v-if="project" :initial="initial" submit-label="Guardar" @submit="save" />
  </div>
</template>

<style scoped>
.head { position: sticky; top: var(--top-height); z-index: 5; }
</style>
