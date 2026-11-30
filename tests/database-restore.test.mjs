import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { applyPendingRestore } from '../src/main/features/database/services/restore.ts'

test('applies a staged backup while preserving the previous database until replacement', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'vnite-restore-'))
  try {
    const data = path.join(root, 'database')
    await mkdir(data)
    await mkdir(`${data}.restore-ready`)
    await writeFile(path.join(data, 'old'), 'old')
    await writeFile(path.join(`${data}.restore-ready`, 'new'), 'new')
    await applyPendingRestore(data)
    assert.equal(await readFile(path.join(data, 'new'), 'utf8'), 'new')
    assert.equal(await readFile(path.join(`${data}.restore-old`, 'old'), 'utf8'), 'old')
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
