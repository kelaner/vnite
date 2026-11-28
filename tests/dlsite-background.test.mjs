import { test } from 'node:test'
import assert from 'node:assert/strict'
import { extractDlsiteBackgrounds } from '../src/main/features/scraper/providers/dlsite/background.ts'

test('extracts DLsite sample and product content images from current and legacy markup', () => {
  const html = `<img data-src="//img.dlsite.jp/RJ_img_smp1.jpg">
    <source srcset="//img.dlsite.jp/RJ_img_main.webp 1x, //img.dlsite.jp/RJ_img_main2.webp 2x">
    <picture><source srcset="//img.dlsite.jp/RJ_img_smp2.webp"><img src="//img.dlsite.jp/RJ_img_smp2.jpg"></picture>
    <div class="c-productContent__file"><a href="//img.dlsite.jp/modpub/images2/parts/RJ/scene.jpg"><picture><img src="//img.dlsite.jp/modpub/images2/parts/RJ/scene.jpg"></picture></a></div>
    <img src="//img.dlsite.jp/banner.jpg">`
  assert.deepEqual(extractDlsiteBackgrounds(html), [
    'https://img.dlsite.jp/RJ_img_smp1.jpg',
    'https://img.dlsite.jp/RJ_img_main.webp',
    'https://img.dlsite.jp/RJ_img_smp2.webp',
    'https://img.dlsite.jp/modpub/images2/parts/RJ/scene.jpg'
  ])
})
