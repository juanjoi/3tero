<script setup lang="ts">
// Tags typed one by one: Enter, a comma or leaving the field adds them; Backspace on empty removes the last.
const props = defineProps<{ suggestions?: string[], placeholder?: string, inputId?: string }>()
const tags = defineModel<string[]>({ required: true })

const draft = ref('')
const listId = useId()
const options = computed(() => (props.suggestions ?? []).filter(n => !tags.value.includes(n)))

function commit() {
  for (const raw of draft.value.split(',')) {
    const name = raw.trim()
    if (name && !tags.value.includes(name)) tags.value.push(name)
  }
  draft.value = ''
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'Enter' || e.key === ',') {
    e.preventDefault()
    commit()
  }
  else if (e.key === 'Backspace' && !draft.value && tags.value.length) {
    tags.value.pop()
  }
}
defineExpose({ commit })
</script>

<template>
  <div class="tags-box">
    <span v-for="(t, i) in tags" :key="t" class="chip tag-chip" :style="tagStyle(t)">
      {{ t }}
      <button type="button" :aria-label="`Quitar ${t}`" @click="tags.splice(i, 1)"><Icon name="x" :size="14" /></button>
    </span>
    <input
      :id="inputId"
      v-model="draft"
      class="tag-input"
      :list="listId"
      :placeholder="tags.length ? '' : placeholder"
      @keydown="onKey"
      @blur="commit"
      @paste="() => nextTick(commit)"
    >
    <datalist :id="listId"><option v-for="n in options" :key="n" :value="n" /></datalist>
  </div>
</template>

<style scoped>
.tags-box {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
  min-height: var(--tap);
  padding: 0.35rem 0.5rem;
  border: 1px solid var(--border);
  background: var(--surface);
}
.tags-box:focus-within { outline: 2px solid var(--accent); outline-offset: -2px; }
.tag-chip { padding-right: 0.15rem; }
.tag-chip button { display: grid; place-items: center; padding: 0.1rem; border: 0; background: none; color: inherit; cursor: pointer; }
.tag-input { flex: 1; min-width: 8rem; min-height: 2rem; border: 0; background: none; outline: none; }
</style>
