<script setup lang="ts">
/**
 * The project status on its page: the same bar as on the cards, with arrows to move it one step back or
 * forward; tapping a segment jumps to that status.
 */
const props = defineProps<{ status: ProjectStatus, busy?: boolean }>()
const emit = defineEmits<{ change: [status: ProjectStatus] }>()
const index = computed(() => PROJECT_STATUSES.indexOf(props.status))
const prev = computed(() => PROJECT_STATUSES[index.value - 1])
const next = computed(() => PROJECT_STATUSES[index.value + 1])
</script>

<template>
  <div class="stepper" role="group" aria-label="Estado">
    <button
      type="button"
      class="arrow"
      :disabled="!prev || busy"
      :aria-label="prev ? `Pasar a ${STATUS_META[prev].label}` : 'Es el primer estado'"
      :title="prev ? `Pasar a ${STATUS_META[prev].label}` : undefined"
      @click="prev && emit('change', prev)"
    >
      <Icon name="chevron-left" />
    </button>
    <div class="segs">
      <button
        v-for="(s, i) in PROJECT_STATUSES"
        :key="s"
        type="button"
        class="seg"
        :class="{ reached: i <= index, now: i === index }"
        :style="{ '--step': `var(--${s})`, '--step-on': `var(--${s}-on)` }"
        :disabled="busy"
        :aria-pressed="s === status"
        :aria-label="STATUS_META[s].label"
        :title="STATUS_META[s].label"
        @click="s !== status && emit('change', s)"
      >
        <template v-if="i === index">{{ STATUS_META[s].label }}</template>
      </button>
    </div>
    <button
      type="button"
      class="arrow"
      :disabled="!next || busy"
      :aria-label="next ? `Pasar a ${STATUS_META[next].label}` : 'Es el último estado'"
      :title="next ? `Pasar a ${STATUS_META[next].label}` : undefined"
      @click="next && emit('change', next)"
    >
      <Icon name="chevron-right" />
    </button>
  </div>
</template>

<style scoped>
.stepper { display: flex; min-height: 3rem; border-bottom: 1px solid var(--border); background: var(--surface); }
.arrow { flex: none; display: grid; place-items: center; width: 3rem; padding: 0; border: 0; background: var(--surface); color: var(--accent); cursor: pointer; }
.arrow:first-child { border-right: 1px solid var(--border); }
.arrow:last-child { border-left: 1px solid var(--border); }
.arrow:hover:not(:disabled) { background: var(--surface-2); }
.arrow:disabled { color: var(--border-strong); cursor: default; }
.segs { flex: 1; min-width: 0; display: flex; }
.seg { flex: 1 1 0; min-width: 0.75rem; padding: 0; border: 0; background: var(--surface); cursor: pointer; transition: background-color 0.3s ease; }
.seg + .seg { border-left: 1px solid var(--border); }
.seg:hover:not(:disabled):not(.reached) { background: var(--surface-2); }
.seg.reached { background: var(--step); border-left-color: transparent; }
.seg.reached:hover:not(:disabled) { filter: brightness(1.05); }
.seg:disabled { cursor: wait; }
.seg.now {
  flex: 0 1 auto;
  padding: 0 0.9rem;
  overflow: hidden;
  color: var(--step-on);
  font-size: 0.95rem;
  font-weight: 800;
  white-space: nowrap;
  cursor: default;
}
</style>
