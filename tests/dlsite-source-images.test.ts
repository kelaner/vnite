import { test } from 'node:test'
import assert from 'node:assert/strict'
import { saveSourceImages } from '../src/main/features/adder/services/dlsite-source-images'

test('downloads only selected images and reports failures without overwriting', async () => {
  const fetched: string[] = []
  const saved: string[] = []
  const failed = await saveSourceImages(
    { cover: ['cover'], background: ['background'], icon: [] },
    ['cover'],
    async (url) => {
      fetched.push(url)
      throw new Error('network')
    },
    async (type) => {
      saved.push(type)
    }
  )
  assert.deepEqual(fetched, ['cover'])
  assert.deepEqual(saved, [])
  assert.deepEqual(failed, ['cover'])
})
