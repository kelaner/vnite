import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  mergeSourceExtras,
  mergeSourceMetadata
} from '../src/main/features/adder/services/dlsite-source-merge'

test('updates only selected available fields and respects array rules', () => {
  const old = { name: 'old', description: 'keep', tags: ['a', 'b'], developers: ['old'] }
  const incoming = { name: 'new', description: '', tags: ['b', 'c'], developers: ['new'] }
  assert.deepEqual(mergeSourceMetadata(old, incoming, ['tags', 'description'], 'merge'), {
    ...old,
    tags: ['a', 'b', 'c']
  })
  assert.deepEqual(mergeSourceMetadata(old, incoming, ['tags'], 'append').tags, [
    'a',
    'b',
    'b',
    'c'
  ])
  assert.deepEqual(mergeSourceMetadata(old, incoming, ['tags'], 'replace').tags, ['b', 'c'])
})

test('does not update fields omitted from the selection', () => {
  const old = { name: 'old', developers: ['old'], genres: ['keep'] }
  const incoming = { name: 'new', developers: ['new'], genres: ['new'] }
  assert.deepEqual(mergeSourceMetadata(old, incoming, ['name'], 'replace'), { ...old, name: 'new' })
})

test('preserves existing extras while merging the extra field and selected credits', () => {
  const old = [
    { key: 'Custom field', value: ['keep'] },
    { key: 'Author', value: ['Old author'] },
    { key: 'Illustration', value: ['Old illustrator'] }
  ]
  const incoming = [
    { key: 'Custom field', value: ['new'] },
    { key: 'Author', value: ['New author'] },
    { key: 'Illustration', value: ['New illustrator'] }
  ]
  const result = mergeSourceExtras(old, incoming, ['extra', 'authors'], 'merge')
  assert.deepEqual(result, [
    { key: 'Custom field', value: ['keep'] },
    { key: 'Custom field', value: ['new'] },
    { key: '作者', value: ['Old author', 'New author'] },
    { key: 'Illustration', value: ['Old illustrator'] }
  ])
})

test('leaves all extras untouched when neither extra nor a credit field is selected', () => {
  const old = [{ key: 'Author', value: ['Old author'] }]
  assert.deepEqual(mergeSourceExtras(old, [], ['name'], 'replace'), old)
})
