<script setup lang="ts">
/**
 * The main screen: Proyectos, Filamentos and Cola side by side in a strip.
 * On phones they are swiped sideways; the tabs at the top pick one too. Each
 * part scrolls on its own, so coming back to it keeps where it was. The
 * address follows the part in sight (/, /filaments, /queue).
 */
// One page for the three parts (/, /filaments, /queue). Not route aliases: the router takes an alias
// for the same place and skips the navigation. A fixed key keeps the strip mounted across them.
definePageMeta({
  key: 'home',
  validate: route => !route.params.section || ['filaments', 'queue'].includes(String(route.params.section)),
})

const route = useRoute()
const router = useRouter()
const { current, progress } = useSections()
const index = computed(() => Math.max(0, SECTIONS.findIndex(s => s.id === current.value)))
useHead({ title: () => `${SECTIONS[index.value]!.label} · 3tero` })

const strip = ref<HTMLElement>()
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

function scrollTo(i: number, smooth: boolean) {
  const el = strip.value
  if (!el) return
  el.scrollTo({ left: i * el.clientWidth, behavior: smooth && !reduceMotion() ? 'smooth' : 'auto' })
}

// A tab (or Back) changed the part: slide there. Ignored while the strip itself moved the address.
let fromSwipe = false
watch(index, (i) => {
  if (fromSwipe) {
    fromSwipe = false
    return
  }
  scrollTo(i, true)
})

// Swiping: the tab line follows; once the strip settles, the address catches up.
let settle: ReturnType<typeof setTimeout> | undefined
function onScroll() {
  const el = strip.value
  if (!el || !el.clientWidth) return
  progress.value = el.scrollLeft / el.clientWidth
  clearTimeout(settle)
  settle = setTimeout(() => {
    const i = Math.min(SECTIONS.length - 1, Math.max(0, Math.round(el.scrollLeft / el.clientWidth)))
    progress.value = null
    if (i !== index.value) {
      fromSwipe = true
      router.replace({ path: SECTIONS[i]!.path, query: route.query })
    }
  }, 120)
}

// Keep the open part in place when the window is resized or rotated.
function onResize() { scrollTo(index.value, false) }
onMounted(() => {
  scrollTo(index.value, false)
  window.addEventListener('resize', onResize)
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  clearTimeout(settle)
  progress.value = null
})
</script>

<template>
  <div ref="strip" class="strip" @scroll.passive="onScroll">
    <section class="part" aria-label="Proyectos" :inert="index !== 0 && progress === null ? true : undefined">
      <ProjectsPanel />
    </section>
    <section class="part" aria-label="Filamentos" :inert="index !== 1 && progress === null ? true : undefined">
      <FilamentsPanel />
    </section>
    <section class="part" aria-label="Cola" :inert="index !== 2 && progress === null ? true : undefined">
      <QueuePanel />
    </section>
  </div>
</template>

<style scoped>
.strip {
  display: flex;
  height: calc(100dvh - var(--top-height));
  overflow-x: auto;
  overflow-y: hidden;
  overscroll-behavior-x: contain;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
}
.strip::-webkit-scrollbar { display: none; }
.part {
  flex: 0 0 100%;
  min-width: 0;
  overflow-y: auto;
  overscroll-behavior-y: contain;
  scroll-snap-align: start;
  scroll-snap-stop: always;
  padding-bottom: env(safe-area-inset-bottom);
}
</style>
