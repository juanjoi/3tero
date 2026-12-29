# Design

## Mockups
Interactive canvas (private link, owner only): https://claude.ai/artifact/L6knFcGbyedNiqtCLEvv9i

| Screen | Device | Notes |
|---|---|---|
| Home | Phone 390×844 | Search, status chips (interactive filter), 2-column cards, FAB, bottom nav |
| Project detail | Phone | Hero gallery, tags, status stepper, KPIs (cost/grams/time), primary action "Log print", tabs Files / Prints / Description / Info (interactive) |
| Log print | Phone (bottom sheet) | File used, result, grams per filament pre-filled from 3MF, photo, real time, "mark as printed + final" |
| Import | Phone | Shared URL, step progress, images, title, **profile picker with A1 mini preselected**, tags, attribution |
| Board | Tablet landscape 1194×834 | Kanban — **dropped** (2026-11-22), mockup kept for reference only |

Source of the mockups (HTML) is kept in `docs/design/mockups/`.

## Tokens

Since 2026-12-29 ([ADR 0009](../adr/0009-flat-design-shared-with-the-house-apps.md)) 3tero shares the
flat look of the other house apps: square cells edge to edge, 1px borders, rows with the name in small
capitals and actions as cells on the right. The mockups above show the earlier rounded design. Source of
truth: `app/assets/css/main.css`.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#F3F5F9` | `#0E131C` | app background |
| `--surface` | `#FFFFFF` | `#161D2A` | rows, cells |
| `--surface-2` | `#EAEEF5` | `#1F2838` | section rows, hover |
| `--text` | `#1C2333` | `#E7ECF5` | main text |
| `--text-muted` | `#5D687C` | `#9BA6B9` | secondary text |
| `--border` | `#DDE2EB` | `#2A3447` | lines between cells |
| `--accent` | `#2563EB` | `#60A5FA` | primary buttons, active tab, links |
| `--accent-soft` | `#DBE7FE` | `#1C3157` | selected backgrounds |
| `--danger` | `#C2410C` | `#FB923C` | delete |
| `--idea` | `#CBDAF6` | `#44567D` | status Idea (whitish blue) |
| `--modeling` | `#9DBCF3` | `#3A5F9F` | status Modelado |
| `--sliced` | `#5A8CEC` | `#4F86E6` | status Laminado |
| `--printed` | `#1D4ED8` | `#7CB6FB` | status Impreso (strongest) |

- Font: the system rounded sans (`ui-rounded`, Nunito, Quicksand, system-ui).
- Radius 0. Touch targets ≥ 44 px; rows 3.5 rem; top bar 3.25 rem.
- Light and dark follow the system; there is no setting in the app.
- Status is one blue that grows stronger from Idea to Impreso, drawn as a bar of four segments (reached ones filled): with the current segment named: `StatusTrack` at the bottom of each card (shows only), `StatusStepper` on the project page (arrows to move one step, segments to jump).
- Icons: Lucide, inlined in `app/utils/icons.ts`.

## Motion rules
See PROJECT_PLAN §5.3. Use transforms/opacity only; respect `prefers-reduced-motion`.
