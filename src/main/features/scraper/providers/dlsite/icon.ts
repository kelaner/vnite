export function getDlsiteMainImage(srcset: string): string {
  const candidate = srcset
    .split(',')
    .map((item) => item.trim().split(/\s+/)[0])
    .find((url) => url.includes('_img_main'))
  return candidate?.startsWith('//') ? `https:${candidate}` : candidate || ''
}

export async function getDlsiteIconUrl(
  cover: string,
  id: string,
  exists: (url: string) => Promise<boolean>
): Promise<string> {
  const workId = id.trim().toUpperCase()
  let parsed: URL
  try {
    parsed = new URL(cover)
  } catch {
    return ''
  }
  const parts = parsed.pathname.split('/')
  if (
    parsed.protocol !== 'https:' ||
    parsed.hostname !== 'img.dlsite.jp' ||
    !parsed.pathname.startsWith('/modpub/images2/work/') ||
    ![workId + '_img_main.jpg', workId + '_img_main.webp'].includes(parts.at(-1) || '')
  )
    return ''
  parts[parts.length - 1] = workId + '_img_sam_mini.jpg'
  parsed.pathname = parts.join('/')
  parsed.search = ''
  const url = parsed.toString()
  return (await exists(url)) ? url : ''
}
