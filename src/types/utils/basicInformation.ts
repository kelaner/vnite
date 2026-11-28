type Extra = { key: string; value: string[] }[]
export type SourceId = { source: string; name: string; id: string }
export function markSourceRecent(order: string[] = [], source: string): string[] {
  return [source, ...order.filter((item) => item !== source)]
}
export const DEFAULT_ID_SOURCES = [
  { id: 'steam', name: 'Steam' },
  { id: 'vndb', name: 'VNDB' },
  { id: 'bangumi', name: 'Bangumi' },
  { id: 'ymgal', name: '月幕Galgame' },
  { id: 'igdb', name: 'IGDB' },
  { id: 'dlsite', name: 'DLsite' },
  { id: 'getchu', name: 'Getchu' },
  { id: 'fanza', name: 'FANZA' },
  { id: 'erogamescape', name: 'ErogameScape' }
]

export function getSourceIds(
  metadata: object,
  sources: { id: string; name: string }[]
): SourceId[] {
  const values = metadata as Record<string, unknown>
  const ids = sources.flatMap((source) => {
    const value = values[source.id + 'Id']
    const id = typeof value === 'string' ? value.trim() : ''
    return id ? [{ source: source.id, name: source.name, id }] : []
  })
  const order = Array.isArray(values.sourceIdOrder) ? values.sourceIdOrder : []
  return ids.sort((a, b) => {
    const aIndex = order.indexOf(a.source)
    const bIndex = order.indexOf(b.source)
    return (aIndex < 0 ? Infinity : aIndex) - (bIndex < 0 ? Infinity : bIndex) || 0
  })
}

export function chooseSourceId(ids: SourceId[], preferred: string): SourceId | undefined {
  return ids.find((item) => item.source === preferred) || ids[0]
}

export function selectUpdateSource(
  ids: SourceId[],
  defaultSource: string
): { source: string; id: string } {
  return ids.length ? { source: ids[0].source, id: ids[0].id } : { source: defaultSource, id: '' }
}
export type CreditField = 'authors' | 'illustrators' | 'voiceActors'

const aliases: Record<CreditField, string[]> = {
  authors: ['作者', '作家', '著者', 'author', 'authors', '原作'],
  illustrators: [
    '插画',
    '插畫',
    '原画',
    '原畫',
    'イラスト',
    'illustration',
    'illustrator',
    '원화',
    'художник'
  ],
  voiceActors: [
    '声优',
    '聲優',
    '声優',
    '配音',
    'voice',
    'voice actor',
    'voice actors',
    '성우',
    'актор дубляжу'
  ]
}

export function filterCreditExtras(extra: Extra = []): Extra {
  return extra.filter(
    (item) => !Object.values(aliases).some((keys) => keys.includes(item.key.trim().toLowerCase()))
  )
}

export function readCredits(extra: Extra = []): Record<CreditField, string[]> {
  const result = {
    authors: [] as string[],
    illustrators: [] as string[],
    voiceActors: [] as string[]
  }
  for (const field of Object.keys(result) as CreditField[]) {
    result[field] = [
      ...new Set(
        extra
          .filter((item) => aliases[field].includes(item.key.trim().toLowerCase()))
          .flatMap((item) => item.value)
          .filter((value) => value.trim().length > 0)
      )
    ]
  }
  return result
}

export function writeCredit(extra: Extra, field: CreditField, values: string[]): Extra {
  const rest = extra.filter((item) => !aliases[field].includes(item.key.trim().toLowerCase()))
  return values.length ? [...rest, { key: aliases[field][0], value: values }] : rest
}

export const CREDIT_FIELDS: CreditField[] = ['authors', 'illustrators', 'voiceActors']

export function updateCredits(
  extra: Extra,
  original: Extra,
  sources: Extra[],
  fields: CreditField[],
  strategy: 'replace' | 'merge' | 'append'
): Extra {
  let result = extra
  const old = readCredits(original)
  for (const field of CREDIT_FIELDS) {
    let values = old[field]
    let changed = false
    if (fields.includes(field)) {
      const candidates = sources.map((source) => readCredits(source)[field]).filter((v) => v.length)
      if (candidates.length) {
        changed = true
        const incoming = readCredits(sources[0] || [])[field].length
          ? candidates[0]
          : candidates.flat()
        values = strategy === 'replace' ? incoming : [...values, ...incoming]
        if (strategy === 'merge') values = [...new Set(values)]
      }
    }
    if (changed) {
      result = writeCredit(result, field, values)
    } else {
      result = [
        ...result.filter((item) => !aliases[field].includes(item.key.trim().toLowerCase())),
        ...original.filter((item) => aliases[field].includes(item.key.trim().toLowerCase()))
      ]
    }
  }
  return result
}

export function findDlsiteId(sites: { url: string }[] = []): string {
  for (const site of sites) {
    try {
      const url = new URL(site.url)
      if (url.hostname === 'dlsite.com' || url.hostname.endsWith('.dlsite.com')) {
        const match = url.pathname.match(/\/product_id\/((?:RJ|VJ|BJ)\d+)\.html/i)
        if (match) return match[1].toUpperCase()
      }
    } catch {
      /* Ignore malformed URLs. */
    }
  }
  return ''
}
