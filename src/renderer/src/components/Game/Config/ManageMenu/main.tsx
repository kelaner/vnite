import { DEFAULT_PLAY_STATUS_ORDER } from '@appTypes/models'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { eventBus } from '~/app/events'
import { ipcManager } from '~/app/ipc'
import { useLibrarybarStore } from '~/components/Librarybar/store'
import {
  DropdownMenuGroup,
  DropdownMenuCheckboxItem,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from '~/components/ui/dropdown-menu'
import { useConfigLocalState, useConfigState, useGameLocalState, useGameState } from '~/hooks'
import { useGameAdderStore } from '~/pages/GameAdder/store'
import { RecalculateLastRunDateAlertDialog } from '../../Overview/Record/RecalculateLastRunDateAlertDialog'
import { useGameDetailStore } from '../../store'
import { DeleteGameAlert } from './DeleteGameAlert'

export function ManageMenu({
  gameId,
  openInformationEditorDialog,
  openDlsiteSourceDialog
}: {
  gameId: string
  openInformationEditorDialog: () => void
  openDlsiteSourceDialog: () => void
}): React.JSX.Element {
  const { t } = useTranslation('game')
  const [gamePath] = useGameLocalState(gameId, 'path.gamePath')
  const [launcherMode] = useGameLocalState(gameId, 'launcher.mode')
  const [scriptCommands] = useGameLocalState(gameId, 'launcher.scriptConfig.command')
  const [localeEmulatorPath] = useConfigLocalState('game.linkage.localeEmulator.path')
  const [dpiOverride, setDpiOverride] = useGameLocalState(gameId, 'launcher.useDpiOverride')
  const useLocale =
    launcherMode === 'script' &&
    !!localeEmulatorPath.trim() &&
    scriptCommands?.length === 1 &&
    scriptCommands[0] === '"' + localeEmulatorPath.trim() + '" "' + gamePath + '"'
  const [rootPath] = useGameLocalState(gameId, 'utils.rootPath')
  const [gameName] = useGameState(gameId, 'metadata.name')
  const [originalName] = useGameState(gameId, 'metadata.originalName')
  const [nsfw, setNsfw] = useGameState(gameId, 'apperance.nsfw')
  const [playStatus, setPlayStatus] = useGameState(gameId, 'record.playStatus')
  const [selectedGroup] = useConfigState('game.gameList.selectedGroup')
  const [showLogo] = useConfigState('appearances.gameDetail.showLogo')
  const { refreshGameList } = useLibrarybarStore.getState()
  const setIsEditingLogo = useGameDetailStore((state) => state.setIsEditingLogo)
  const setIsPlayTimeEditorDialogOpen = useGameDetailStore(
    (state) => state.setIsPlayTimeEditorDialogOpen
  )
  const setIsScoreEditorDialogOpen = useGameDetailStore((state) => state.setIsScoreEditorDialogOpen)
  const setIsStorageSizeDialogOpen = useGameDetailStore((state) => state.setIsStorageSizeDialogOpen)
  const openGameAdder = useGameAdderStore((state) => state.open)

  const changePlayStatus = (value: typeof playStatus): void => {
    setPlayStatus(value)
    eventBus.emit('game:play-status-changed', { gameId, status: value }, { source: 'manage-menu' })
    if (selectedGroup === 'record.playStatus') {
      refreshGameList()
    }
  }

  return (
    <>
      <DropdownMenuGroup>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>{t('detail.manage.title')}</DropdownMenuSubTrigger>
          <DropdownMenuPortal>
            <DropdownMenuSubContent className="">
              <DropdownMenuCheckboxItem
                checked={useLocale}
                onCheckedChange={async (checked) => {
                  try {
                    await ipcManager.invoke(
                      'launcher:select-preset',
                      checked ? 'le' : 'default',
                      gameId
                    )
                  } catch (error) {
                    toast.error(String(error))
                  }
                }}
              >
                {t('detail.localeLaunch', { defaultValue: 'Launch with locale emulator' })}
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem checked={dpiOverride} onCheckedChange={setDpiOverride}>
                {t('detail.dpiOverride', { defaultValue: 'Override high DPI scaling' })}
              </DropdownMenuCheckboxItem>
              <DropdownMenuSeparator />
              {/* Edit Game Logo */}
              {showLogo && (
                <DropdownMenuItem
                  onClick={() => {
                    setIsEditingLogo(true)
                  }}
                >
                  {t('detail.manage.editLogo')}
                </DropdownMenuItem>
              )}
              {/* Play Status Menu */}
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  {t('detail.header.playStatus.label')}
                </DropdownMenuSubTrigger>
                <DropdownMenuPortal>
                  <DropdownMenuSubContent>
                    {DEFAULT_PLAY_STATUS_ORDER.map((status) => (
                      <DropdownMenuItem
                        key={status}
                        onClick={() => changePlayStatus(status)}
                        className={playStatus === status ? 'bg-accent' : ''}
                      >
                        {t(`utils:game.playStatus.${status}`)}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuSubContent>
                </DropdownMenuPortal>
              </DropdownMenuSub>
              {/* Change Score */}
              <DropdownMenuItem onSelect={() => setIsScoreEditorDialogOpen(true)}>
                {t('detail.header.rating.tooltip')}
              </DropdownMenuItem>
              {/* Mark as NSFW */}
              <DropdownMenuItem onClick={() => setNsfw(!nsfw)}>
                {nsfw ? t('detail.manage.unmarkNSFW') : t('detail.manage.markNSFW')}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={openDlsiteSourceDialog}>
                {t('detail.manage.dlsiteSource', { defaultValue: 'Update from DLsite source' })}
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              {/* Edit Game Information */}
              <DropdownMenuItem onSelect={openInformationEditorDialog}>
                {t('detail.manage.editInfo')}
              </DropdownMenuItem>
              {/* Edit Play Time */}
              <DropdownMenuItem onClick={() => setIsPlayTimeEditorDialogOpen(true)}>
                {t('detail.manage.editPlayTime')}
              </DropdownMenuItem>
              {/* Update Metadata */}
              <DropdownMenuItem
                onClick={() => {
                  openGameAdder({ dbId: gameId, name: originalName?.trim() || gameName })
                }}
              >
                {t('detail.manage.downloadMetadata')}
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              {/* Create Shortcut */}
              {/* Only show if gamePath is set */}
              {gamePath !== '' && (
                <DropdownMenuItem
                  onClick={async () => {
                    try {
                      const targetPath = await ipcManager.invoke('system:select-path-dialog', [
                        'openDirectory'
                      ])
                      if (!targetPath) {
                        return
                      }
                      await ipcManager.invoke('utils:create-game-shortcut', gameId, targetPath)
                      toast.success(t('detail.manage.notifications.shortcutCreated'))
                    } catch (_error) {
                      toast.error(t('detail.manage.notifications.shortcutError'))
                    }
                  }}
                >
                  {t('detail.manage.createShortcut')}
                </DropdownMenuItem>
              )}
              {/* Browse Local Files */}
              {/* Only work if rootPath is set */}
              <DropdownMenuItem
                onClick={() => {
                  if (!rootPath) {
                    toast.warning(t('detail.manage.notifications.gamePathNotSet'))
                  } else {
                    ipcManager.invoke('system:open-path-in-explorer', rootPath)
                  }
                }}
              >
                {t('detail.manage.browseLocalFiles')}
              </DropdownMenuItem>
              {/* Calculate Storage Size */}
              <DropdownMenuItem
                onClick={() => {
                  setIsStorageSizeDialogOpen(true)
                }}
              >
                {t('detail.manage.editStorageSize')}
              </DropdownMenuItem>
              {/* Recalculate Last Run Date */}
              <RecalculateLastRunDateAlertDialog gameId={gameId}>
                <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                  {t('detail.manage.recalculateLastRunDate')}
                </DropdownMenuItem>
              </RecalculateLastRunDateAlertDialog>

              <DropdownMenuSeparator />

              {/* Delete Game */}
              <DeleteGameAlert gameId={gameId}>
                <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                  {t('detail.manage.delete')}
                </DropdownMenuItem>
              </DeleteGameAlert>
            </DropdownMenuSubContent>
          </DropdownMenuPortal>
        </DropdownMenuSub>
      </DropdownMenuGroup>
    </>
  )
}
