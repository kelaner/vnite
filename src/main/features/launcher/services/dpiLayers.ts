const DPI_LAYERS = new Set([
  'HIGHDPIAWARE',
  'DPIUNAWARE',
  'GDIDPISCALING',
  'PERPROCESSSYSTEMDPIFORCEON',
  'PERPROCESSSYSTEMDPIFORCEOFF'
])

export function updateDpiLayers(current: string, enabled: boolean): string {
  const layers = current
    .split(/\s+/)
    .filter((layer) => layer && layer !== '~' && !DPI_LAYERS.has(layer.toUpperCase()))
  if (enabled) layers.push('HIGHDPIAWARE', 'PERPROCESSSYSTEMDPIFORCEOFF')
  return layers.length ? '~ ' + layers.join(' ') : ''
}
