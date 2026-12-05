import * as cheerio from 'cheerio'

export type DlsiteWorkPage = {
  requestedUrl: string
  finalUrl: string
  section: string
  html: string
}

export async function fetchDlsiteWorkPage(
  id: string,
  language: string,
  fetchPage: (url: string, options?: RequestInit) => Promise<Response>
): Promise<DlsiteWorkPage | null> {
  const workId = id.trim().toUpperCase()
  const section = workId.startsWith('VJ') ? 'pro' : 'maniax'
  const requestedUrl = `https://www.dlsite.com/${section}/work/=/product_id/${workId}.html?locale=${language}`
  const response = await fetchPage(requestedUrl, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/96.0.4664.110 Safari/537.36',
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
      'Accept-Language': 'zh-CN,zh;q=0.9,ja;q=0.8,en;q=0.7',
      Cookie: `adultchecked=1; locale=${language}`
    }
  })
  const html = await response.text()
  const canonical = cheerio.load(html)('link[rel="canonical"]').attr('href')
  const finalUrl = canonical || response.url || requestedUrl
  const finalPage = new URL(finalUrl)
  const finalWorkId = finalPage.pathname.match(/product_id\/([^.]+)\.html/i)?.[1]
  if (
    finalPage.hostname !== 'www.dlsite.com' ||
    finalWorkId?.toUpperCase() !== workId ||
    !/work\/=/i.test(finalPage.pathname)
  )
    return null
  return { requestedUrl, finalUrl, section: finalPage.pathname.split('/')[1] || section, html }
}
