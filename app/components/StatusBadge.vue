<script setup lang="ts">
defineProps<{ status: ProjectStatus }>()
</script>

<template>
  <span class="tag" :class="`status-${status}`">{{ STATUS_META[status].label }}</span>
</template>
