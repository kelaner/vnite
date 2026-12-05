import { test } from 'node:test'
import assert from 'node:assert/strict'
import { updateDpiLayers } from '../src/main/features/launcher/services/dpiLayers.ts'

test('enabling DPI override preserves unrelated compatibility settings', () => {
  assert.equal(
    updateDpiLayers('~ RUNASADMIN DPIUNAWARE GDIDPISCALING', true),
    '~ RUNASADMIN HIGHDPIAWARE PERPROCESSSYSTEMDPIFORCEOFF'
  )
})

test('disabling DPI override preserves unrelated settings', () => {
  assert.equal(
    updateDpiLayers('~ RUNASADMIN HIGHDPIAWARE PERPROCESSSYSTEMDPIFORCEOFF', false),
    '~ RUNASADMIN'
  )
  assert.equal(updateDpiLayers('~ HIGHDPIAWARE PERPROCESSSYSTEMDPIFORCEOFF', false), '')
})
