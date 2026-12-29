/**
 * Links to open a 3MF of a project in Bambu Lab's apps:
 * - computer: Bambu Studio through its `bambustudio://open?file=<url>` link (the one MakerWorld uses);
 * - Android: Bambu Handy through an intent that opens the file link with the app, falling back to a
 *   plain download when Handy is not installed or does not take it. Handy only prints sliced files.
 * iPhone has no known link for Handy: the file is downloaded and shared from there.
 */
const HANDY_PACKAGE = 'bbl.intl.bambulab.com'

export function useBambu() {
  // Known only in the browser; empty while rendering on the server, so the button shows after hydration.
  const platform = ref<'desktop' | 'android' | 'ios' | null>(null)
  onMounted(() => {
    const ua = navigator.userAgent
    platform.value = /Android/i.test(ua) ? 'android' : /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'ios' : 'desktop'
  })

  function fileUrl(projectId: string, f: ProjectFile) {
    return `${location.origin}/api/projects/${projectId}/files/${f.id}/download/${encodeURIComponent(f.originalName)}`
  }

  /** Where the "open with" button goes for this file, or null when there is none on this device. */
  function openLink(projectId: string, f: ProjectFile): { href: string, label: string } | null {
    if (f.format !== '3mf' || !platform.value) return null
    const url = fileUrl(projectId, f)
    if (platform.value === 'desktop') return { href: `bambustudio://open?file=${encodeURIComponent(url)}`, label: 'Bambu Studio' }
    if (platform.value === 'android' && f.kind === 'sliced') {
      const u = new URL(url)
      const intent = `intent://${u.host}${u.pathname}#Intent;scheme=${u.protocol.replace(':', '')};action=android.intent.action.VIEW;`
        + `package=${HANDY_PACKAGE};S.browser_fallback_url=${encodeURIComponent(url)};end`
      return { href: intent, label: 'Bambu Handy' }
    }
    return null
  }

  return { platform, openLink }
}
