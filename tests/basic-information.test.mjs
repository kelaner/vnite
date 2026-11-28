import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  readCredits,
  writeCredit,
  findDlsiteId,
  getSourceIds,
  chooseSourceId,
  markSourceRecent
} from '../src/types/utils/basicInformation.ts'
import { selectUpdateSource, filterCreditExtras } from '../src/types/utils/basicInformation.ts'
import { updateCredits } from '../src/types/utils/basicInformation.ts'

test('blank credit values are treated as missing', () => {
  assert.deepEqual(readCredits([{ key: '作者', value: ['', '   '] }]).authors, [])
})

test('updates selected credits while preserving other credits and extra fields', () => {
  const old = [
    { key: '作者', value: ['A'] },
    { key: '原画', value: ['P'] },
    { key: '音乐', value: ['M'] }
  ]
  const result = updateCredits(
    old,
    old,
    [
      [
        { key: 'author', value: ['B'] },
        { key: '声优', value: ['V'] }
      ]
    ],
    ['authors'],
    'merge'
  )
  assert.deepEqual(readCredits(result), {
    authors: ['A', 'B'],
    illustrators: ['P'],
    voiceActors: []
  })
  assert.deepEqual(filterCreditExtras(result), [{ key: '音乐', value: ['M'] }])
})

test('credit replacement keeps old values when all sources are empty and uses fallback per field', () => {
  const old = [
    { key: '作者', value: ['A'] },
    { key: '原画', value: ['P'] }
  ]
  const result = updateCredits(
    old,
    old,
    [[{ key: '作者', value: ['B'] }], [{ key: '原画', value: ['Q'] }]],
    ['authors', 'illustrators', 'voiceActors'],
    'replace'
  )
  assert.deepEqual(readCredits(result), { authors: ['B'], illustrators: ['Q'], voiceActors: [] })
  assert.deepEqual(readCredits(updateCredits(old, old, [[]], ['authors'], 'replace')).authors, [
    'A'
  ])
})

test('credit append includes values from all fallback sources and preserves duplicates', () => {
  const result = updateCredits(
    [{ key: '作者', value: ['A'] }],
    [{ key: '作者', value: ['A'] }],
    [[], [{ key: '作者', value: ['B'] }], [{ key: '作者', value: ['C', 'B'] }]],
    ['authors'],
    'append'
  )
  assert.deepEqual(readCredits(result).authors, ['A', 'B', 'C'])
  assert.deepEqual(result.find((item) => item.key === '作者')?.value, ['A', 'B', 'C', 'B'])
})

test('updates prefer the first displayed ID and fall back to the default source', () => {
  const ids = [
    { source: 'dlsite', name: 'DLsite', id: 'RJ123456' },
    { source: 'steam', name: 'Steam', id: '1' }
  ]
  assert.deepEqual(selectUpdateSource(ids, 'steam'), { source: 'dlsite', id: 'RJ123456' })
  assert.deepEqual(selectUpdateSource([], 'steam'), { source: 'steam', id: '' })
})

test('extra information excludes credit aliases while keeping other fields', () => {
  const extra = [
    { key: '作者', value: ['A'] },
    { key: 'Illustrator', value: ['B'] },
    { key: '声優', value: ['C'] },
    { key: '音乐', value: ['D'] }
  ]
  assert.deepEqual(filterCreditExtras(extra), [extra[3]])
})

test('reads old multilingual credits and preserves unrelated fields when editing', () => {
  const extra = [
    { key: '原画', value: ['A'] },
    { key: 'Illustrator', value: ['A', 'B'] },
    { key: '声優', value: ['C'] },
    { key: '音乐', value: ['D'] }
  ]
  assert.deepEqual(readCredits(extra), {
    authors: [],
    illustrators: ['A', 'B'],
    voiceActors: ['C']
  })
  assert.deepEqual(readCredits(writeCredit(extra, 'illustrators', ['E'])).illustrators, ['E'])
  assert.deepEqual(writeCredit(extra, 'illustrators', ['E']).find((x) => x.key === '音乐')?.value, [
    'D'
  ])
})

test('recently saved source IDs come first, leaving legacy IDs in their original order', () => {
  const sources = [
    { id: 'steam', name: 'Steam' },
    { id: 'bangumi', name: 'Bangumi' },
    { id: 'dlsite', name: 'DLsite' }
  ]
  let order = markSourceRecent([], 'dlsite')
  order = markSourceRecent(order, 'bangumi')
  order = markSourceRecent(order, 'dlsite')
  assert.deepEqual(order, ['dlsite', 'bangumi'])
  assert.deepEqual(
    getSourceIds(
      { steamId: '1', bangumiId: '2', dlsiteId: '3', sourceIdOrder: order },
      sources
    ).map((item) => item.source),
    ['dlsite', 'bangumi', 'steam']
  )
})

test('finds an ID only in a DLsite work URL', () => {
  assert.equal(
    findDlsiteId([
      { url: 'https://www.dlsite.com/maniax/work/=/product_id/RJ123456.html', label: 'DLsite' }
    ]),
    'RJ123456'
  )
  assert.equal(findDlsiteId([{ url: 'https://example.com/RJ123456', label: 'other' }]), '')
})

test('uses stored IDs for available sources and selects the preferred available source', () => {
  const sources = [
    { id: 'steam', name: 'Steam' },
    { id: 'bangumi', name: 'Bangumi' },
    { id: 'dlsite', name: 'DLsite' }
  ]
  const ids = getSourceIds({ bangumiId: '123', dlsiteId: 'RJ01738470' }, sources)
  assert.deepEqual(ids, [
    { source: 'bangumi', name: 'Bangumi', id: '123' },
    { source: 'dlsite', name: 'DLsite', id: 'RJ01738470' }
  ])
  assert.equal(chooseSourceId(ids, 'dlsite')?.id, 'RJ01738470')
  assert.equal(chooseSourceId(ids, 'steam')?.id, '123')
  assert.equal(chooseSourceId([], 'steam'), undefined)
})
