type Extra = { key: string; value: string[] }[]

export function mergeExtraInformation(
  existing: Extra,
  incoming: Extra,
  strategy: 'merge' | 'append'
): Extra {
  const values = new Map(existing.map(({ key, value }) => [key, value]))
  for (const item of incoming) {
    const combined = [...(values.get(item.key) || []), ...item.value]
    values.set(item.key, strategy === 'merge' ? [...new Set(combined)] : combined)
  }
  return Array.from(values, ([key, value]) => ({ key, value }))
}
