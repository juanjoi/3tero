<script setup lang="ts">
import type { z } from 'zod'

type Output = z.output<typeof projectCreateSchema>

const props = defineProps<{
  initial?: Partial<ProjectCreateInput>
  submitLabel: string
  showStatus?: boolean
}>()
const emit = defineEmits<{ submit: [value: Output] }>()

interface FormState {
  title: string
  description: string
  status: ProjectStatus
  tags: string[]
  sourceUrl: string
}

const state = reactive<FormState>({
  title: '',
  description: '',
  status: 'idea',
  tags: [],
  sourceUrl: '',
  ...(props.initial as Partial<FormState>),
})

const { data: allTags } = useFetch<TagWithCount[]>('/api/tags')

const tagNames = computed(() => (allTags.value ?? []).map(t => t.name))
const tagsInput = useTemplateRef<{ commit: () => void }>('tagsInput')

const errors = ref<Record<string, string>>({})
const loading = ref(false)
function onSubmit() {
  tagsInput.value?.commit()
  const parsed = projectCreateSchema.safeParse(state)
  if (!parsed.success) {
    errors.value = Object.fromEntries(parsed.error.issues.map(i => [String(i.path[0]), i.message]))
    return
  }
  errors.value = {}
  loading.value = true
  try {
    emit('submit', parsed.data)
  }
  finally {
    loading.value = false
  }
}
</script>

<template>
  <form class="form" novalidate @submit.prevent="onSubmit">
    <label class="field">
      <span class="label">Título</span>
      <input v-model="state.title" class="input title" required maxlength="200" autofocus :aria-invalid="!!errors.title">
      <span v-if="errors.title" class="error">Ponle un título.</span>
    </label>

    <div v-if="showStatus" class="field">
      <span class="label">Estado</span>
      <div class="segments" role="group" aria-label="Estado">
        <button
          v-for="s in PROJECT_STATUSES"
          :key="s"
          type="button"
          :aria-pressed="state.status === s"
          @click="state.status = s"
        >
          {{ STATUS_META[s].label }}
        </button>
      </div>
    </div>

    <div class="field">
      <label class="label" for="tag-input">Etiquetas</label>
      <TagsInput ref="tagsInput" v-model="state.tags" input-id="tag-input" :suggestions="tagNames" placeholder="taller, regalos…" />
      <span class="help">{{ tagNames.length ? `Existentes: ${tagNames.slice(0, 8).join(', ')}` : 'Escribe y pulsa Enter' }}</span>
    </div>

    <label class="field">
      <span class="label">Descripción</span>
      <textarea v-model="state.description" class="textarea" rows="4" />
    </label>

    <label class="field">
      <span class="label">Enlace original</span>
      <input v-model="state.sourceUrl" type="url" class="input" placeholder="makerworld.com/models/…" :aria-invalid="!!errors.sourceUrl">
      <span v-if="errors.sourceUrl" class="error">No parece un enlace válido.</span>
    </label>

    <div class="form-actions">
      <button type="button" class="btn btn-ghost" @click="$router.back()">Cancelar</button>
      <button type="submit" class="btn btn-primary" :disabled="loading"><span v-if="loading" class="spinner" />{{ submitLabel }}</button>
    </div>
  </form>
</template>

<style scoped>
.title { font-size: 1.15rem; font-weight: 700; }
.error { color: var(--danger); font-size: 0.85rem; font-weight: 600; }
</style>
