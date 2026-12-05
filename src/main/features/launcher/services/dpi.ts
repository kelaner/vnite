import { execFile } from 'child_process'
import { promisify } from 'util'
import { updateDpiLayers } from './dpiLayers'

const run = promisify(execFile)
const key = String.raw`HKCU\Software\Microsoft\Windows NT\CurrentVersion\AppCompatFlags\Layers`

export async function applyDpiOverride(gamePath: string, enabled: boolean): Promise<void> {
  if (process.platform !== 'win32' || !gamePath.toLowerCase().endsWith('.exe')) return

  const script = String.raw`$key = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey('Software\Microsoft\Windows NT\CurrentVersion\AppCompatFlags\Layers'); if ($key) { $value = $key.GetValue($env:VNITE_DPI_GAME_PATH, ''); [Console]::Out.Write([Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes([string]$value))) }`
  const encoded = Buffer.from(script, 'utf16le').toString('base64')
  const { stdout } = await run(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-EncodedCommand', encoded],
    {
      env: { ...process.env, VNITE_DPI_GAME_PATH: gamePath },
      windowsHide: true
    }
  )
  const oldValue = Buffer.from(stdout.trim(), 'base64').toString('utf8')
  const nextValue = updateDpiLayers(oldValue, enabled)
  if (oldValue === nextValue) return
  if (nextValue) {
    await run('reg.exe', ['add', key, '/v', gamePath, '/t', 'REG_SZ', '/d', nextValue, '/f'], {
      windowsHide: true
    })
  } else if (oldValue) {
    await run('reg.exe', ['delete', key, '/v', gamePath, '/f'], { windowsHide: true })
  }
}
