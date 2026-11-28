import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mergeExtraInformation } from '../src/main/features/adder/services/extraMerge.ts'

const existing = [
  { key: '作者', value: ['A', 'B'] },
  { key: '音乐', value: ['M'] }
]
const incoming = [
  { key: '作者', value: ['B', 'C'] },
  { key: '声优', value: ['V'] }
]

test('merge retains old credit values and deduplicates matching values', () => {
  assert.deepEqual(mergeExtraInformation(existing, incoming, 'merge'), [
    { key: '作者', value: ['A', 'B', 'C'] },
    { key: '音乐', value: ['M'] },
    { key: '声优', value: ['V'] }
  ])
})

test('append retains old values and appends duplicates', () => {
  assert.deepEqual(mergeExtraInformation(existing, incoming, 'append')[0], {
    key: '作者',
    value: ['A', 'B', 'B', 'C']
  })
})

test('merging successive fallback sources preserves previous values', () => {
  const first = mergeExtraInformation(existing, incoming, 'merge')
  assert.deepEqual(
    mergeExtraInformation(first, [{ key: '作者', value: ['C', 'D'] }], 'merge')[0].value,
    ['A', 'B', 'C', 'D']
  )
})
