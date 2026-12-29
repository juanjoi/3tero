<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()
const notFound = computed(() => props.error.statusCode === 404)
useHead({ title: () => `${notFound.value ? 'No encontrado' : 'Error'} · 3tero` })
</script>

<template>
  <div class="app">
    <header class="top"><TopBar /></header>
    <main class="page">
      <div class="section-row"><h1 class="section-name">{{ notFound ? 'No encontrado' : 'Algo ha fallado' }}</h1></div>
      <div class="empty">
        <p>{{ notFound ? 'Esta página o este proyecto no existe.' : error.statusMessage || 'Error inesperado.' }}</p>
        <button type="button" class="btn btn-primary" @click="clearError({ redirect: '/' })">Volver a Proyectos</button>
      </div>
    </main>
  </div>
</template>

<style scoped>
.top { position: sticky; top: 0; z-index: 20; }
.empty .btn { margin-top: 1rem; }
</style>
