// Model file detection: STL and STEP are 3D models; a 3MF can be a model or a sliced print file.

export type ModelFormat = 'stl' | '3mf' | 'step'

export const MODEL_EXTENSIONS = /\.(stl|3mf|step|stp)$/i

export function detectModel(originalName: string, head: Buffer): { format: ModelFormat, kind: 'model' | 'sliced', ext: string } {
  const name = originalName.toLowerCase()
  if (name.endsWith('.3mf')) {
    // A 3MF is a ZIP container
    if (head.subarray(0, 4).toString('binary') !== 'PK\x03\x04') {
      throw createError({ statusCode: 415, statusMessage: 'El 3MF no es válido (no es un ZIP)' })
    }
    const sliced = name.endsWith('.gcode.3mf')
    return { format: '3mf', kind: sliced ? 'sliced' : 'model', ext: sliced ? '.gcode.3mf' : '.3mf' }
  }
  if (name.endsWith('.stl')) {
    return { format: 'stl', kind: 'model', ext: '.stl' }
  }
  if (name.endsWith('.step') || name.endsWith('.stp')) {
    // STEP (ISO 10303-21) is plain text that starts with this header
    if (!head.subarray(0, 64).toString('latin1').includes('ISO-10303-21')) {
      throw createError({ statusCode: 415, statusMessage: 'El STEP no es válido' })
    }
    return { format: 'step', kind: 'model', ext: name.endsWith('.stp') ? '.stp' : '.step' }
  }
  throw createError({ statusCode: 415, statusMessage: 'Solo se admiten ficheros STL, STEP y 3MF' })
}
