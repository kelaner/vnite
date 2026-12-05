import * as cheerio from 'cheerio'

export function extractDlsiteBackgrounds(html: string): string[] {
  const $ = cheerio.load(html)
  const screenshots: string[] = []
  $('[data-src], img[src], source[srcset], .c-productContent__file a[href]').each((_, element) => {
    const node = $(element)
    if (node.is('img') && node.parent('picture').find('source[srcset]').length) return
    const candidate =
      node.attr('data-src') || node.attr('srcset') || node.attr('src') || node.attr('href') || ''
    let url = candidate.split(',')[0].trim().split(/\s+/)[0]
    if (url.startsWith('//')) url = `https:${url}`
    if (
      url &&
      !url.includes('no_img_main') &&
      (url.includes('_img_main') ||
        url.includes('_img_smp') ||
        node.is('.c-productContent__file a[href]')) &&
      !screenshots.includes(url)
    )
      screenshots.push(url)
  })
  return screenshots
}
