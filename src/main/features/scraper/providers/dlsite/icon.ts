export function getDlsiteMainImage(srcset: string, workId?: string): string {
  const candidate = srcset
    .split(',')
    .map((item) => item.trim().split(/\s+/)[0])
    .find((url) => {
      if (!url.includes('_img_main') || url.includes('no_img_main')) return false
      if (!workId) return true
      try {
        const pathname = new URL(url, 'https://www.dlsite.com').pathname
        return pathname.split('/').at(-1)?.toUpperCase().startsWith(`${workId.trim().toUpperCase()}_IMG_MAIN`) ?? false
      } catch {
        return false
      }
    })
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
  const fileName = parts.at(-1) || ''
  const mainFileMatch = fileName.match(new RegExp(`^${workId}_img_main(?:_\\d+x\\d+)?\\.(?:jpg|jpeg|png|webp)$`, 'i'))
  if (
    parsed.protocol !== 'https:' ||
    parsed.hostname !== 'img.dlsite.jp' ||
    !(/^\/(?:modpub|resize)\/images2\/work\//i.test(parsed.pathname)) ||
    !mainFileMatch
  )
    return ''
  parts[parts.length - 1] = workId + '_img_sam_mini.jpg'
  const candidatePaths = [parts.join('/')]
  if (parsed.pathname.startsWith('/resize/')) {
    candidatePaths.push(parts.join('/').replace('/resize/', '/modpub/'))
  }
  parsed.search = ''
  for (const candidatePath of candidatePaths) {
    parsed.pathname = candidatePath
    const url = parsed.toString()
    if (await exists(url)) return url
  }
  return ''
}
