import * as cheerio from 'cheerio'

export function parseDlsiteSource(html: string) {
  const $ = cheerio.load(html)
  const canonical = $('link[rel="canonical"]').attr('href') || ''
  const parsedUrl = new URL(canonical)
  const id = parsedUrl.pathname.match(/\/product_id\/((?:RJ|VJ|BJ)\d+)\.html/i)?.[1]?.toUpperCase()
  if (
    parsedUrl.protocol !== 'https:' ||
    parsedUrl.hostname !== 'www.dlsite.com' ||
    parsedUrl.username ||
    parsedUrl.password ||
    !id
  )
    throw new Error('无效的 DLsite 作品源码')
  let product: any
  $('script[type="application/ld+json"]').each((_, node) => {
    try {
      const value = JSON.parse($(node).text())
      if (value['@type'] === 'Product' && String(value.sku).toUpperCase() === id) product = value
    } catch {
      /* Ignore unrelated structured data. */
    }
  })
  if (!product) throw new Error('源码中的商品 ID 不一致或缺少商品资料')
  const name = product?.name || $('#work_name').text().trim()
  if (!name) throw new Error('源码中没有找到作品名称')
  const heading = $('#work_name').text().trim()
  if (heading && heading.normalize('NFKC') !== name.trim().normalize('NFKC'))
    throw new Error('源码中的作品名称不一致')
  const images = { cover: [] as string[], background: [] as string[], icon: [] as string[] }
  const addImage = (src: string): void => {
    try {
      const url = new URL(src, canonical)
      const filename = url.pathname.split('/').at(-1)?.toUpperCase() || ''
      if (
        url.protocol !== 'https:' ||
        url.hostname !== 'img.dlsite.jp' ||
        url.username ||
        url.password ||
        url.search ||
        url.hash ||
        !filename.startsWith(id + '_IMG_')
      )
        return
      const target = /^.+_IMG_MAIN\./.test(filename)
        ? images.cover
        : /^.+_IMG_SMP\d+\./.test(filename)
          ? images.background
          : undefined
      if (target && !target.includes(url.href)) target.push(url.href)
      if (target === images.cover && !images.icon.includes(url.href)) images.icon.push(url.href)
    } catch {
      /* Ignore malformed or relative placeholders. */
    }
  }
  $('img[src], source[srcset]').each((_, node) => {
    addImage(
      ($(node).attr('srcset') || $(node).attr('src') || '').split(',')[0].trim().split(/\s+/)[0]
    )
  })
  if (Array.isArray(product.image))
    product.image.filter((url: unknown): url is string => typeof url === 'string').forEach(addImage)
  const maker = typeof product?.brand?.name === 'string' ? product.brand.name : ''
  let releaseDate = ''
  const tags: string[] = []
  const genres: string[] = []
  const platforms: string[] = []
  const publishers: string[] = []
  const extra: { key: string; value: string[] }[] = []
  $('.c-productInfo__key, th').each((_, node) => {
    const label = $(node).text().trim()
    const value = $(node).next('dd, td')
    if (/^(发售日|発売日|販売日|Release Date)$/i.test(label)) {
      const match = value.text().match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/)
      if (match)
        releaseDate = `${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}`
    }
    const values = value
      .find('a')
      .map((_, item) => $(item).text().trim())
      .get()
      .filter(Boolean)
    if (/^(分类|ジャンル|Genre)$/.test(label)) {
      tags.push(...values)
      genres.push(...values)
    }
    if (/^(平台|対応OS|対応OS環境|Operating System|Platform)$/i.test(label))
      platforms.push(...values)
    if (/^(支持的语言|対応言語|Supported Languages)$/i.test(label) && values.length)
      extra.push({ key: label, value: values })
    if (/^(发行商|出版社|Publisher)$/i.test(label)) publishers.push(...values)
    if (
      /^(作者|作家|著者|原画|イラスト|插画|声優|声优|Author|Illustration|Voice)$/.test(label) &&
      values.length
    )
      extra.push({ key: label, value: values })
  })
  const descriptions = $('.c-productContent')
    .map((_, node) => {
      const content = $(node).clone()
      content.find('script, style, input, textarea, select').remove()
      return content.text().trim()
    })
    .get()
    .filter(Boolean)
  const description =
    descriptions.join('\n\n') ||
    (typeof product.description === 'string' ? product.description : '')
  return {
    id,
    metadata: {
      name,
      originalName: name,
      releaseDate,
      description,
      developers: maker ? [maker] : [],
      publishers: [...new Set(publishers)],
      genres: [...new Set(genres)],
      platforms: [...new Set(platforms)],
      relatedSites: [{ label: 'DLsite', url: `https://www.dlsite.com${parsedUrl.pathname}` }],
      tags: [...new Set(tags)],
      extra
    },
    images
  }
}
