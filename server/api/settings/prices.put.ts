// Saves the €/kg of PLA and PETG. Prints already logged keep the price they had.
export default defineEventHandler(async (event) => {
  const prices = await readValidatedBody(event, filamentPricesSchema.parse)
  await setSetting('filamentPrices', prices)
  return prices
})
