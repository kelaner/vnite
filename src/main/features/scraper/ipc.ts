import { ScraperIdentifier } from '@appTypes/utils'
import { GameDBManager } from '~/core/database'
import { ipcManager } from '~/core/ipc'
import { scraperManager } from './services'
import { cacheDescriptionImages } from './services/descriptionImageCache'
import { ScraperCapabilities } from './services/types'
import { parseDlsiteSource } from './providers/dlsite/source-import'
import { mergeSourceExtras, mergeSourceMetadata } from '../adder/services/dlsite-source-merge'
import { saveSourceImages } from '../adder/services/dlsite-source-images'
import { net } from 'electron'
import { findDlsiteId } from '@appTypes/utils/basicInformation'

export function setupScraperIPC(): void {
  const pending = new Map<string, ReturnType<typeof parseDlsiteSource>>()
  ipcManager.handle('scraper:dlsite-source-parse', async (_, gameId: string, html: string) => {
    pending.delete(gameId)
    const parsed = parseDlsiteSource(html)
    const game = await GameDBManager.getGame(gameId)
    const existing = game.metadata.dlsiteId || findDlsiteId(game.metadata.relatedSites)
    if (existing && existing.trim().toUpperCase() !== parsed.id)
      throw new Error('源码作品 ID 与游戏已有 DLsite ID 不一致')
    pending.set(gameId, parsed)
    return parsed
  })
  ipcManager.handle('scraper:dlsite-source-cancel', (_, gameId: string) => {
    pending.delete(gameId)
  })
  ipcManager.handle(
    'scraper:dlsite-source-update',
    async (_, gameId: string, fields: string[], strategy: 'replace' | 'append' | 'merge') => {
      if (!['replace', 'append', 'merge'].includes(strategy))
        throw new Error('无效的源码合并规则')
      const parsed = pending.get(gameId)
      pending.delete(gameId)
      if (!parsed) throw new Error('源码资料已失效，请重新粘贴')
      const game = await GameDBManager.getGame(gameId)
      const existing = game.metadata.dlsiteId || findDlsiteId(game.metadata.relatedSites)
      if (existing && existing.trim().toUpperCase() !== parsed.id)
        throw new Error('源码作品 ID 与游戏已有 DLsite ID 不一致')
      const allowed = [
        'name',
        'originalName',
        'releaseDate',
        'description',
        'developers',
        'publishers',
        'genres',
        'platforms',
        'tags',
        'relatedSites'
      ]
      game.metadata = mergeSourceMetadata(
        game.metadata,
        parsed.metadata,
        fields.filter((field) => allowed.includes(field)),
        strategy
      )
      game.metadata.extra = mergeSourceExtras(
        game.metadata.extra || [],
        parsed.metadata.extra,
        fields,
        strategy
      )
      await GameDBManager.setGame(gameId, game)
      return saveSourceImages(
        parsed.images,
        fields,
        async (url) => {
          const response = await net.fetch(url, { redirect: 'error', credentials: 'omit' })
          if (!response.ok) throw new Error(`Image download failed: ${response.status}`)
          return Buffer.from(await response.arrayBuffer())
        },
        async (type, data) => GameDBManager.setGameImage(gameId, type, data)
      )
    }
  )
  ipcManager.handle('scraper:search-games', async (_, dataSource: string, gameName: string) => {
    return await scraperManager.searchGames(dataSource, gameName)
  })

  ipcManager.handle(
    'scraper:check-game-exists',
    async (_, dataSource: string, identifier: ScraperIdentifier) => {
      return await scraperManager.checkGameExists(dataSource, identifier)
    }
  )

  ipcManager.handle(
    'scraper:get-game-metadata',
    async (_, dataSource: string, identifier: ScraperIdentifier) => {
      return await scraperManager.getGameMetadata(dataSource, identifier)
    }
  )

  ipcManager.handle(
    'scraper:get-game-score',
    async (_, dataSource: string, identifier: ScraperIdentifier) => {
      return await scraperManager.getGameScore(dataSource, identifier)
    }
  )

  ipcManager.handle(
    'scraper:get-game-backgrounds',
    async (_, dataSource: string, identifier: ScraperIdentifier) => {
      return await scraperManager.getGameBackgrounds(dataSource, identifier)
    }
  )

  ipcManager.handle(
    'scraper:get-game-wide-covers',
    async (_, dataSource: string, identifier: ScraperIdentifier) => {
      return await scraperManager.getGameWideCovers(dataSource, identifier)
    }
  )

  ipcManager.handle(
    'scraper:get-game-covers',
    async (_, dataSource: string, identifier: ScraperIdentifier) => {
      return await scraperManager.getGameCovers(dataSource, identifier)
    }
  )

  ipcManager.handle(
    'scraper:get-game-icons',
    async (_, dataSource: string, identifier: ScraperIdentifier) => {
      return await scraperManager.getGameIcons(dataSource, identifier)
    }
  )

  ipcManager.handle(
    'scraper:get-game-logos',
    async (_, dataSource: string, identifier: ScraperIdentifier) => {
      return await scraperManager.getGameLogos(dataSource, identifier)
    }
  )

  ipcManager.handle(
    'scraper:get-game-description-list',
    async (_, identifier: ScraperIdentifier) => {
      return await scraperManager.getGameDescriptionList(identifier)
    }
  )

  ipcManager.handle(
    'scraper:apply-game-description',
    async (_, gameId: string, description: string) => {
      await GameDBManager.setGameValue(gameId, 'metadata.description', description)
      await cacheDescriptionImages(gameId, description)
    }
  )

  ipcManager.handle('scraper:get-game-tags-list', async (_, identifier: ScraperIdentifier) => {
    return await scraperManager.getGameTagsList(identifier)
  })

  ipcManager.handle(
    'scraper:get-game-extra-info-list',
    async (_, identifier: ScraperIdentifier) => {
      return await scraperManager.getGameExtraInfoList(identifier)
    }
  )

  ipcManager.handle(
    'scraper:get-game-developers-list',
    async (_, identifier: ScraperIdentifier) => {
      return await scraperManager.getGameDevelopersList(identifier)
    }
  )

  ipcManager.handle(
    'scraper:get-game-publishers-list',
    async (_, identifier: ScraperIdentifier) => {
      return await scraperManager.getGamePublishersList(identifier)
    }
  )

  ipcManager.handle('scraper:get-game-genres-list', async (_, identifier: ScraperIdentifier) => {
    return await scraperManager.getGameGenresList(identifier)
  })

  ipcManager.handle('scraper:get-game-platforms-list', async (_, identifier: ScraperIdentifier) => {
    return await scraperManager.getGamePlatformsList(identifier)
  })

  ipcManager.handle(
    'scraper:get-game-related-sites-list',
    async (_, identifier: ScraperIdentifier) => {
      return await scraperManager.getGameRelatedSitesList(identifier)
    }
  )

  ipcManager.handle(
    'scraper:get-game-information-list',
    async (_, identifier: ScraperIdentifier) => {
      return await scraperManager.getGameInformationList(identifier)
    }
  )

  ipcManager.handle(
    'scraper:get-provider-infos-with-capabilities',
    async (_, capabilities: ScraperCapabilities[], requireAll = true) => {
      return scraperManager.getProviderInfosWithCapabilities(capabilities, requireAll)
    }
  )
}
