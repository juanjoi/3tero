// Each tag gets a colour of the palette from its name, so it keeps it everywhere without storing one.
const TAG_COLORS = ['red', 'orange', 'amber', 'green', 'teal', 'blue', 'indigo', 'purple', 'pink'] as const

/** CSS variables for a `.chip` of this tag. */
export function tagStyle(name: string): Record<string, string> {
  let hash = 0
  for (const ch of name.toLowerCase()) hash = (hash * 31 + ch.codePointAt(0)!) >>> 0
  const color = TAG_COLORS[hash % TAG_COLORS.length]
  return { '--chip-bg': `var(--${color}-bg)`, '--chip-fg': `var(--${color}-fg)` }
}
