import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseDlsiteSource } from '../src/main/features/scraper/providers/dlsite/source-import'

test('extracts a single DLsite work and its own images from pasted HTML', () => {
  const html = `
  <link rel="canonical" href="https://www.dlsite.com/aix/work/=/product_id/RJ01771500.html">
  <script type="application/ld+json">{"@type":"Product","sku":"RJ01771500","name":"ノエルと明けない迷宮","brand":{"name":"d-cat works"}}</script>
  <img src="//img.dlsite.jp/modpub/images2/work/doujin/RJ01772000/RJ01771500_img_main.jpg">
  <img src="//img.dlsite.jp/modpub/images2/work/doujin/RJ01772000/RJ01771500_img_smp1.jpg">
  <img src="//img.dlsite.jp/modpub/images2/work/doujin/RJ01772000/RJ99999999_img_main.jpg">
  `
  const result = parseDlsiteSource(html)
  assert.equal(result.id, 'RJ01771500')
  assert.equal(result.metadata.name, 'ノエルと明けない迷宮')
  assert.deepEqual(result.metadata.developers, ['d-cat works'])
  assert.match(result.images.cover[0], /RJ01771500_img_main/)
  assert.match(result.images.background[0], /RJ01771500_img_smp1/)
  assert.match(result.images.icon[0], /RJ01771500_img_main/)
})

test('extracts full description, release date and tags from the work page', () => {
  const html = `<link rel="canonical" href="https://www.dlsite.com/aix/work/=/product_id/RJ01771500.html">
  <script type="application/ld+json">{"@type":"Product","sku":"RJ01771500","name":"Example","brand":{"name":"Maker"}}</script>
  <h1 id="work_name">Example</h1><dl><dt class="c-productInfo__key">发售日</dt><dd>2026年11月22日</dd></dl>
  <dl><dt class="c-productInfo__key">分类</dt><dd><a>冒险</a><a>角色扮演</a></dd></dl>
  <div class="c-productContent"><h2>介绍</h2><p>完整正文</p></div>`
  const result = parseDlsiteSource(html)
  assert.equal(result.metadata.releaseDate, '2026-11-22')
  assert.deepEqual(result.metadata.tags, ['冒险', '角色扮演'])
  assert.match(result.metadata.description, /完整正文/)
})

test('rejects missing or inconsistent work identity', () => {
  assert.throws(() => parseDlsiteSource(''))
  assert.throws(() =>
    parseDlsiteSource(
      `<link rel="canonical" href="https://www.dlsite.com/aix/work/=/product_id/RJ01771500.html"><script type="application/ld+json">{"@type":"Product","sku":"RJ99999999","name":"Other"}</script><h1 id="work_name">Other</h1>`
    )
  )
})

test('rejects placeholders, recommendations and image URLs with credentials', () => {
  const html = `<link rel="canonical" href="https://www.dlsite.com/aix/work/=/product_id/RJ01771500.html">
  <script type="application/ld+json">{"@type":"Product","sku":"RJ01771500","name":"Example"}</script>
  <img src="https://www.dlsite.com/images/web/home/no_img_main.gif">
  <img src="https://img.dlsite.jp/RJ99999999_img_main.jpg">
  <img src="https://secret:token@img.dlsite.jp/RJ01771500_img_main.jpg">`
  assert.deepEqual(parseDlsiteSource(html).images.cover, [])
})

test('extracts the supplied real work page', { skip: !process.env.DLSITE_TEST_HTML }, () => {
  const result = parseDlsiteSource(readFileSync(process.env.DLSITE_TEST_HTML!, 'utf8'))
  assert.equal(result.id, 'RJ01771500')
  assert.equal(result.metadata.name, 'ノエルと明けない迷宮')
  assert.deepEqual(result.metadata.developers, ['d-cat works'])
  assert.equal(result.metadata.releaseDate, '2026-11-22')
  assert.ok(result.metadata.description.length > 500)
  assert.ok(result.metadata.tags.length > 0)
  assert.ok(result.images.cover.length > 0)
  assert.ok(result.images.background.length >= 10)
})
