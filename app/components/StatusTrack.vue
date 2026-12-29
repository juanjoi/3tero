<script setup lang="ts">
/**
 * The status as one bar of four segments, Idea → Impreso: the reached ones filled, each a stronger blue
 * than the one before, and the current one wider with its name. Only shows; `StatusStepper` changes it.
 */
const props = defineProps<{ status: ProjectStatus }>()
const index = computed(() => PROJECT_STATUSES.indexOf(props.status))
</script>

<template>
  <div class="track" role="img" :aria-label="`Estado: ${STATUS_META[status].label}`">
    <span
      v-for="(s, i) in PROJECT_STATUSES"
      :key="s"
      class="seg"
      :class="{ reached: i <= index, now: i === index }"
      :style="{ '--step': `var(--${s})`, '--step-on': `var(--${s}-on)` }"
    >
      <template v-if="i === index">{{ STATUS_META[s].label }}</template>
    </span>
  </div>
</template>

<style scoped>
.track { display: flex; min-width: 0; }
.seg { flex: 1 1 0; min-width: 0.4rem; background: var(--surface); transition: background-color 0.3s ease; }
.seg + .seg { border-left: 1px solid var(--border); }
.seg.reached { background: var(--step); border-left-color: transparent; }
.seg.now {
  flex: 0 1 auto;
  display: grid;
  place-items: center;
  padding: 0 0.5rem;
  overflow: hidden;
  color: var(--step-on);
  font-size: 0.75rem;
  font-weight: 800;
  white-space: nowrap;
}
</style>
