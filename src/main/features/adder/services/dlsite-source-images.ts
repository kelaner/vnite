type ImageType = 'cover' | 'background' | 'icon'
export async function saveSourceImages(
  images: Record<ImageType, string[]>,
  fields: string[],
  download: (url: string) => Promise<Buffer>,
  save: (type: ImageType, data: Buffer) => Promise<void>
): Promise<string[]> {
  const failed: string[] = []
  for (const type of ['cover', 'background', 'icon'] as const) {
    if (!fields.includes(type)) continue
    if (!images[type][0]) {
      failed.push(type)
      continue
    }
    try {
      await save(type, await download(images[type][0]))
    } catch {
      failed.push(type)
    }
  }
  return failed
}
