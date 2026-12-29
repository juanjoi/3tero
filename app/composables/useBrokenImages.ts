/**
 * Images that failed to load (missing file, network…), shared by the whole app so a cover that failed
 * on the home shows its placeholder on the project page too. `<img @error="markBroken(src)">`.
 */
const broken = reactive(new Set<string>())

export function useBrokenImages() {
  return {
    isBroken: (src?: string | null) => !!src && broken.has(src),
    markBroken: (src?: string | null) => { if (src) broken.add(src) },
    /** The src to show, or null when there is none or it failed. */
    usable: (src?: string | null) => (src && !broken.has(src) ? src : null),
  }
}
