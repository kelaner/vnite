import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fetchDlsiteWorkPage } from '../src/main/features/scraper/providers/dlsite/work-page'
import { parseDlsiteSearchResults } from '../src/main/features/scraper/providers/dlsite/search'
import { getDlsiteIconUrl, getDlsiteMainImage } from '../src/main/features/scraper/providers/dlsite/icon'
import { extractDlsiteBackgrounds } from '../src/main/features/scraper/providers/dlsite/background'

test('does not treat the DLsite placeholder as a background', () => {
  assert.deepEqual(extractDlsiteBackgrounds('<img src="https://www.dlsite.com/images/web/home/no_img_main.gif">'), [])
})

test('ignores placeholder and other works when looking for the requested cover', () => {
  assert.equal(getDlsiteMainImage('https://www.dlsite.com/images/web/home/no_img_main.gif', 'RJ01771500'), '')
  assert.equal(getDlsiteMainImage('https://img.dlsite.jp/RJ99999999_img_main.jpg', 'RJ01771500'), '')
  assert.equal(getDlsiteMainImage('//img.dlsite.jp/RJ01771500_img_main.webp', 'RJ01771500'), 'https://img.dlsite.jp/RJ01771500_img_main.webp')
})

test('ranks the exact Japanese game title first and keeps its product link ID', () => {
  const results = parseDlsiteSearchResults(`
    <a href="/aix/work/=/product_id/RJ01771500.html" title="ノエルと明けない迷宮">ノエルと明けない迷宮</a>
    <a href="/home/work/=/product_id/RJ01771234.html" title="ノエルと明けない迷宮 番外編">ノエルと明けない迷宮 番外編</a>
  `, 'ノエルと明けない迷宮')
  assert.equal(results[0]?.id, 'RJ01771500')
  assert.equal(results[0]?.name, 'ノエルと明けない迷宮')
})

test('follows a DLsite section redirect and rejects content for another work', async () => {
  const requested: string[] = []
  const page = await fetchDlsiteWorkPage('RJ01771500', 'ja', async (url) => {
    requested.push(url)
    return {
      url: 'https://www.dlsite.com/aix/work/=/product_id/RJ01771500.html',
      text: async () => '<h1 id="work_name">ノエルと明けない迷宮</h1>'
    } as Response
  })
  assert.equal(requested[0], 'https://www.dlsite.com/maniax/work/=/product_id/RJ01771500.html?locale=ja')
  assert.equal(page?.section, 'aix')
  assert.match(page?.html || '', /ノエルと明けない迷宮/)

  const wrongWork = await fetchDlsiteWorkPage('RJ01771500', 'ja', async () => ({
    url: 'https://www.dlsite.com/aix/work/=/product_id/RJ99999999.html',
    text: async () => '<h1 id="work_name">別作品</h1>'
  }) as Response)
  assert.equal(wrongWork, null)
})

test('uses the canonical work URL when Electron reports the original URL', async () => {
  const page = await fetchDlsiteWorkPage('RJ01771500', 'ja', async (url) => ({
    url,
    text: async () => '<link rel="canonical" href="https://www.dlsite.com/aix/work/=/product_id/RJ01771500.html"><h1>ノエルと明けない迷宮</h1>'
  }) as Response)
  assert.equal(page?.section, 'aix')
})

test('derives the work icon from a DLsite resized main image URL', async () => {
  const checked: string[] = []
  const icon = await getDlsiteIconUrl(
    'https://img.dlsite.jp/resize/images2/work/doujin/RJ01771000/RJ01771500_img_main_240x240.jpg',
    'RJ01771500',
    async (url) => {
      checked.push(url)
      return url.includes('/modpub/')
    }
  )
  assert.equal(icon, 'https://img.dlsite.jp/modpub/images2/work/doujin/RJ01771000/RJ01771500_img_sam_mini.jpg')
  assert.equal(checked.length, 2)
})
