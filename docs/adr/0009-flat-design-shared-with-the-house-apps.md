# ADR 0009 — Flat design shared with the house apps, without a UI library

- Status: accepted · 2026-12-29
- Partly supersedes [ADR 0006](0006-inline-ui-no-popups.md) (destructive actions)

## Context
3tero was built on Nuxt UI 4 + Tailwind, with rounded cards, a green accent and a bottom bar on phones.
The other apps of the house (Quereseres and ¡Apunta!) share one look: square cells edge to edge, rows
with the name in small capitals and the actions as cells on the right, a top bar with tabs, and their
own CSS with no component library. The owner wanted 3tero to look and behave like them, with Proyectos,
Materiales (later Filamentos) and Cola as one screen that is swiped sideways on the phone.

## Decision
- **No UI library**: Nuxt UI, Tailwind and the icon collection are removed. The styles are plain CSS
  with tokens (`app/assets/css/main.css`) and scoped styles per component. The Lucide icons in use are
  inlined in `app/utils/icons.ts` and drawn by `<Icon>`.
- **Look**: blue accent `#2563EB`, radius 0, 1px borders between cells, a rounded system font, light
  and dark following the system (no setting in the app).
- **Navigation**: a top bar with the name, three tabs (Proyectos · Filamentos · Cola) and Ajustes as a
  gear cell. The three parts are one page (`pages/[[section]].vue`, addresses `/`, `/filaments`,
  `/queue`) laid out as a horizontal scroll-snap strip: swiped on phones, picked with the tabs, and the
  tab line follows the finger. Route aliases are not used: the router treats an alias as the same
  place and skips the navigation.
- **Asking before destroying**: a small confirmation window (`useConfirm` + `ConfirmHost`, the same as
  in the other apps) replaces `ConfirmButton`. Everything else in ADR 0006 still holds: inline panels,
  dedicated pages for long flows, the fullscreen 3D viewer and toasts.

## Consequences
- The house apps look alike; 3tero ships much less JavaScript and CSS (no Reka UI, no Tailwind).
- Form controls are native (`select`, `input type=number`, checkboxes) and component code is ours to
  keep: tags input, toasts and the confirmation window live in `app/components/ui/`.
- New UI follows these tokens and cells; new icons are added to `app/utils/icons.ts`.
