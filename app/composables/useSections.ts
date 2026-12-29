/** The three parts of the main screen, side by side: swiped on phones, picked from the tabs. */
export const SECTIONS = [
  { id: 'projects', label: 'Proyectos', path: '/' },
  { id: 'filaments', label: 'Filamentos', path: '/filaments' },
  { id: 'queue', label: 'Cola', path: '/queue' },
] as const
export type SectionId = (typeof SECTIONS)[number]['id']

/** Where the strip is, in sections (0 = Proyectos … 2 = Cola), while it is swiped: the tab line follows it. */
const progress = ref<number | null>(null)

export function useSections() {
  const route = useRoute()
  /** Section of the current page: project pages and imports belong to Proyectos; Ajustes to none. */
  const current = computed<SectionId | null>(() => {
    const p = route.path
    if (p.startsWith('/filaments')) return 'filaments'
    if (p.startsWith('/queue')) return 'queue'
    if (p.startsWith('/settings')) return null
    return 'projects'
  })
  return { current, progress }
}
