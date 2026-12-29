<script setup lang="ts">
// A project in the grid; the bar at the bottom only shows its status (it is changed on the project page).
defineProps<{ project: ProjectListItem }>()
</script>

<template>
  <NuxtLink :to="`/projects/${project.id}`" class="tile">
    <div class="open">
      <div class="cover">
        <SafeImg
          :src="project.coverUrl"
          :alt="project.title"
          loading="lazy"
          :style="{ viewTransitionName: `cover-${project.id}` }"
        />
      </div>
      <div class="body">
        <span class="title">{{ project.title }}</span>
        <span v-if="project.tags.length" class="tags">
          <span v-for="t in project.tags" :key="t.id ?? t.name" class="chip" :style="tagStyle(t.name)">{{ t.name }}</span>
        </span>
        <span class="meta">
          <ColorSwatches :colors="project.colors" />
          <span class="cost">{{ project.estCost !== null ? formatEuro(project.estCost) : '' }}</span>
        </span>
      </div>
    </div>
    <StatusTrack :status="project.status" class="status" />
  </NuxtLink>
</template>

<style scoped>
.tile {
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: var(--surface);
  color: var(--text);
  text-decoration: none;
  transition: background-color 0.15s ease;
}
.open { flex: 1; display: flex; flex-direction: column; min-width: 0; transition: background-color 0.15s ease; }
.tile:hover .open { background: color-mix(in srgb, var(--surface-2) 45%, var(--surface)); }
.tile:active img { transform: scale(0.99); }
.cover { aspect-ratio: 4 / 3; overflow: hidden; background: var(--surface-2); }
.cover img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.2s ease; }
.body { flex: 1; display: flex; flex-direction: column; gap: 0.3rem; padding: 0.6rem 0.7rem 0.7rem; }
.title {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  font-weight: 700;
  font-size: 0.95rem;
  line-height: 1.25;
}
.tags { display: flex; flex-wrap: wrap; gap: 0.25rem; max-height: 1.5rem; overflow: hidden; }
.tags .chip { font-size: 0.75rem; }
.meta { margin-top: auto; display: flex; align-items: center; gap: 0.4rem; padding-top: 0.2rem; }
.cost { margin-left: auto; font-size: 0.85rem; font-weight: 800; }
.status { height: 1.6rem; border-top: 1px solid var(--border); }
</style>
