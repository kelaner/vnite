import { CREDIT_FIELDS, updateCredits } from '../../../../types/utils/basicInformation'

export function mergeSourceMetadata<T extends object>(
  current: T,
  incoming: object,
  fields: string[],
  strategy: 'replace' | 'append' | 'merge'
): T {
  const result = { ...current } as Record<string, unknown>
  const values = incoming as Record<string, unknown>
  for (const field of fields) {
    const value = values[field]
    if (
      value === undefined ||
      value === null ||
      value === '' ||
      (Array.isArray(value) && !value.length)
    )
      continue
    if (Array.isArray(value) && Array.isArray(result[field]) && strategy !== 'replace') {
      const combined = [...(result[field] as unknown[]), ...value]
      result[field] =
        strategy === 'merge'
          ? [
              ...new Map(
                combined.map((item) => [
                  typeof item === 'object' ? JSON.stringify(item) : item,
                  item
                ])
              ).values()
            ]
          : combined
    } else result[field] = value
  }
  return result as T
}

export function mergeSourceExtras(
  current: { key: string; value: string[] }[],
  incoming: { key: string; value: string[] }[],
  fields: string[],
  strategy: 'replace' | 'append' | 'merge'
): { key: string; value: string[] }[] {
  const selectedCredits = CREDIT_FIELDS.filter((field) => fields.includes(field))
  let result = fields.includes('extra')
    ? mergeSourceMetadata({ items: current }, { items: incoming }, ['items'], strategy).items
    : current
  if (selectedCredits.length)
    result = updateCredits(result, current, [incoming], selectedCredits, strategy)
  return result
}
