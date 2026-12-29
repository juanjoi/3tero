// Small key/value store (settings table) for family-wide preferences and UI state.
import { eq } from 'drizzle-orm'

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const [row] = await useDb().select().from(schema.settings).where(eq(schema.settings.key, key))
  return (row?.value as T | undefined) ?? fallback
}

export async function setSetting(key: string, value: unknown) {
  await useDb().insert(schema.settings).values({ key, value })
    .onConflictDoUpdate({ target: schema.settings.key, set: { value } })
}

/** €/kg of PLA and PETG (Ajustes). Until they are saved, both use the configured default price. */
export async function getFilamentPrices(): Promise<FilamentPrices> {
  const fallback = Number(useRuntimeConfig().defaultFilamentPricePerKg) || 20
  const saved = await getSetting<Partial<FilamentPrices>>('filamentPrices', {})
  return { PLA: saved.PLA ?? fallback, PETG: saved.PETG ?? fallback }
}
