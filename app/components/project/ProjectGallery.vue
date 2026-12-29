<script setup lang="ts">
const props = defineProps<{ project: ProjectDetail }>()
const emit = defineEmits<{ update: [project: ProjectDetail] }>()
const onError = useApiError()
const { upload, progress, uploading } = useUpload()
const input = useTemplateRef<HTMLInputElement>('input')

const images = computed(() => {
  const list = [...props.project.images]
  const cover = list.findIndex(i => i.id === props.project.coverImageId)
  if (cover > 0) list.unshift(...list.splice(cover, 1))
  return list
})
const current = ref(0)
watch(() => images.value.length, () => (current.value = Math.min(current.value, Math.max(images.value.length - 1, 0))))
const active = computed(() => images.value[current.value])

async function onFiles(e: Event) {
  const files = [...((e.target as HTMLInputElement).files ?? [])]
  ;(e.target as HTMLInputElement).value = ''
  if (!files.length) return
  try {
    emit('update', await upload<ProjectDetail>(`/api/projects/${props.project.id}/images`, files))
    current.value = images.value.length - 1
  }
  catch (err) {
    onError(err, 'No se pudo subir la imagen')
  }
}

async function setCover() {
  if (!active.value) return
  try {
    emit('update', await $fetch<ProjectDetail>(`/api/projects/${props.project.id}`, { method: 'PATCH', body: { coverImageId: active.value.id } }))
    current.value = 0
  }
  catch (err) { onError(err) }
}

const confirm = useConfirm()
async function remove() {
  if (!active.value) return
  if (!await confirm.ask({ title: '¿Borrar esta foto?', action: 'Borrar', danger: true })) return
  try {
    emit('update', await $fetch<ProjectDetail>(`/api/projects/${props.project.id}/images/${active.value.id}`, { method: 'DELETE' }))
  }
  catch (err) { onError(err) }
}
</script>

<template>
  <div class="gallery">
    <Transition name="fade" mode="out-in">
      <SafeImg
        v-if="active"
        :key="active.id"
        :src="active.url"
        :alt="project.title"
        class="photo"
        size="lg"
        label="No se pudo cargar la foto"
        :style="current === 0 ? { viewTransitionName: `cover-${project.id}` } : undefined"
      />
      <button v-else type="button" class="add-first" aria-label="Añadir fotos" @click="input?.click()">
        <CoverPlaceholder size="lg" label="Sin fotos · toca para añadir" />
      </button>
    </Transition>

    <div v-if="images.length > 1" class="dots">
      <button
        v-for="(img, i) in images"
        :key="img.id"
        type="button"
        :aria-label="`Foto ${i + 1}`"
        class="dot"
        :class="{ on: i === current }"
        @click="current = i"
      />
    </div>
    <template v-if="images.length > 1">
      <button type="button" class="nav prev" aria-label="Foto anterior" @click="current = (current - 1 + images.length) % images.length">
        <Icon name="chevron-left" :size="24" />
      </button>
      <button type="button" class="nav next" aria-label="Foto siguiente" @click="current = (current + 1) % images.length">
        <Icon name="chevron-right" :size="24" />
      </button>
    </template>

    <div class="tools">
      <button v-if="active && current !== 0" type="button" class="tool" aria-label="Usar como portada" title="Usar como portada" @click="setCover">
        <Icon name="star" :size="20" />
      </button>
      <button v-if="active" type="button" class="tool" aria-label="Borrar esta foto" title="Borrar esta foto" @click="remove">
        <Icon name="trash-2" :size="20" />
      </button>
      <button type="button" class="tool" aria-label="Añadir fotos" title="Añadir fotos" @click="input?.click()">
        <Icon name="image-plus" :size="20" />
      </button>
    </div>

    <div v-if="uploading" class="uploading"><div class="progress"><span :style="{ width: `${progress}%` }" /></div></div>
    <input ref="input" type="file" accept="image/*" multiple hidden @change="onFiles">
  </div>
</template>

<style scoped>
.gallery { position: relative; aspect-ratio: 4 / 3; overflow: hidden; background: var(--surface-2); }
.photo { width: 100%; height: 100%; object-fit: cover; }
.add-first { display: block; width: 100%; height: 100%; padding: 0; border: 0; background: none; cursor: pointer; }
.add-first:hover :deep(.placeholder) { background-color: color-mix(in srgb, var(--accent) 6%, var(--surface-2)); }
.dots { position: absolute; inset: auto 0 0.75rem 0; display: flex; justify-content: center; gap: 0.35rem; }
.dot { width: 0.45rem; height: 0.45rem; padding: 0; border: 0; border-radius: 999px; background: #fff; opacity: 0.6; box-shadow: 0 1px 3px rgb(0 0 0 / 0.4); cursor: pointer; transition: width 0.2s ease, opacity 0.2s ease; }
.dot.on { width: 1.2rem; opacity: 1; }
.nav, .tool {
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  border: 0;
  background: rgb(15 20 30 / 0.55);
  color: #fff;
  cursor: pointer;
}
.nav:hover, .tool:hover { background: rgb(15 20 30 / 0.75); }
.nav { position: absolute; top: 50%; transform: translateY(-50%); }
.prev { left: 0; }
.next { right: 0; }
/* Photo tools at the bottom right: the top corners hold the page's back, edit and delete */
.tools { position: absolute; right: 0; bottom: 0; display: flex; gap: 1px; }
.uploading { position: absolute; inset: auto 0 0 0; padding: 0.6rem; background: color-mix(in srgb, var(--surface) 90%, transparent); }
.fade-enter-active, .fade-leave-active { transition: opacity .2s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
