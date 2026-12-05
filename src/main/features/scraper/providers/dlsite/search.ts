import * as cheerio from 'cheerio'

export type DlsiteSearchResult = {
  id: string
  name: string
  releaseDate: string
  developers: string[]
}

export function parseDlsiteSearchResults(data: string, gameName: string): DlsiteSearchResult[] {
  const $ = cheerio.load(data)
  const results: DlsiteSearchResult[] = []
  const seen = new Set<string>()
  const resultElements = $('.search_result_img_box_inner').length
    ? $('.search_result_img_box_inner')
    : $('[data-list_item_product_id]').length
      ? $('[data-list_item_product_id]')
      : $('a[href*="/work/=/product_id/"]')
  resultElements.each((_, element) => {
    let id = $(element).attr('data-list_item_product_id') || ''
    if (!id) {
      const href =
        $(element).attr('href') ||
        $(element).find('a.work_thumb_inner, a[href*="/work/=/product_id/"]').first().attr('href') ||
        ''
      id = href.match(/product_id\/([^.]+)\.html/i)?.[1] || ''
    }
    id = id.toUpperCase()

    const workLinks = $(element)
      .filter('a[href*="/work/=/product_id/"]')
      .add($(element).find('a[href*="/work/=/product_id/"]'))
    const workLink = workLinks
      .filter((_, link) => $(link).attr('href')?.match(/product_id\/([^.]+)\.html/i)?.[1]?.toUpperCase() === id)
      .first()
    const nameElement = $(element).find('.work_name a, a[title]').first()
    const name =
      nameElement.attr('title') ||
      nameElement.text().trim() ||
      workLink.attr('title') ||
      workLink.text().trim() ||
      $(element).attr('title') ||
      $(element).text().trim()
    const developer = $(element).find('.maker_name a, [class*="maker"] a').first().text().trim()

    if (name && id && !seen.has(id)) {
      seen.add(id)
      results.push({ id, name, releaseDate: '', developers: developer ? [developer] : [] })
    }
  })
  const normalizedName = gameName.trim().normalize('NFKC').toLocaleLowerCase()
  return results.sort((a, b) => {
    const aExact = a.name.normalize('NFKC').toLocaleLowerCase() === normalizedName
    const bExact = b.name.normalize('NFKC').toLocaleLowerCase() === normalizedName
    return Number(bExact) - Number(aExact)
  })
}
