import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  getDlsiteIconUrl,
  getDlsiteMainImage
} from '../src/main/features/scraper/providers/dlsite/icon.ts'

test('extracts a usable main image URL from srcset candidates', () => {
  assert.equal(
    getDlsiteMainImage(
      '//img.dlsite.jp/modpub/images2/work/doujin/RJ01242000/RJ01241743_img_main.webp 1x, //img.dlsite.jp/other.webp 2x'
    ),
    'https://img.dlsite.jp/modpub/images2/work/doujin/RJ01242000/RJ01241743_img_main.webp'
  )
})

test('derives the icon from the actual DLsite cover directory', async () => {
  const cover =
    'https://img.dlsite.jp/modpub/images2/work/doujin/RJ01739000/RJ01738470_img_main.webp'
  assert.equal(
    await getDlsiteIconUrl(cover, 'RJ01738470', async () => true),
    'https://img.dlsite.jp/modpub/images2/work/doujin/RJ01739000/RJ01738470_img_sam_mini.jpg'
  )
})

test('does not return a missing icon or derive one from an unrelated URL', async () => {
  const cover =
    'https://img.dlsite.jp/modpub/images2/work/doujin/RJ01242000/RJ01241743_img_main.jpg'
  assert.equal(await getDlsiteIconUrl(cover, 'RJ01241743', async () => false), '')
  assert.equal(
    await getDlsiteIconUrl('https://example.com/image.jpg', 'RJ01241743', async () => true),
    ''
  )
})
