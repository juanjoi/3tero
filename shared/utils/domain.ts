// Domain constants shared by app and server (auto-imported from `shared/utils`).

export const PROJECT_STATUSES = ['idea', 'modeling', 'sliced', 'printed'] as const
export type ProjectStatus = (typeof PROJECT_STATUSES)[number]

/** Filaments with their own price (Ajustes). Any other type is priced as PLA. */
export const PRICED_FILAMENTS = ['PLA', 'PETG'] as const
export type PricedFilament = (typeof PRICED_FILAMENTS)[number]
export type FilamentPrices = Record<PricedFilament, number>

export const PRINT_RESULTS = ['success', 'partial', 'failed'] as const
export type PrintResult = (typeof PRINT_RESULTS)[number]

export const STATUS_META: Record<ProjectStatus, { label: string, color: string, icon: string }> = {
  idea: { label: 'Idea', color: '#D6E2F7', icon: 'lightbulb' },
  modeling: { label: 'Modelado', color: '#9DBCF3', icon: 'pencil-ruler' },
  sliced: { label: 'Laminado', color: '#5A8CEC', icon: 'layers' },
  printed: { label: 'Impreso', color: '#1D4ED8', icon: 'check-circle-2' },
}

/** Build volume of the Bambu Lab A1 mini, in mm */
export const PRINTER_VOLUME_MM = { x: 180, y: 180, z: 180 } as const
