import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ipcManager } from '~/app/ipc'
import { Button } from '~/components/ui/button'
import { Checkbox } from '~/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '~/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '~/components/ui/select'
import { Textarea } from '~/components/ui/textarea'

type Parsed = {
  id: string
  metadata: { name: string }
  images: { cover: string[]; background: string[]; icon: string[] }
}
const fields = [
  'name',
  'originalName',
  'releaseDate',
  'description',
  'developers',
  'publishers',
  'genres',
  'platforms',
  'tags',
  'relatedSites',
  'extra',
  'authors',
  'illustrators',
  'voiceActors',
  'cover',
  'background',
  'icon'
]

export function DlsiteSourceDialog({
  gameId,
  open,
  close
}: {
  gameId: string
  open: boolean
  close: () => void
}): React.JSX.Element {
  const { t } = useTranslation('game')
  const [html, setHtml] = useState('')
  const [parsed, setParsed] = useState<Parsed | null>(null)
  const [selected, setSelected] = useState<string[]>([])
  const [strategy, setStrategy] = useState<'replace' | 'merge' | 'append'>('replace')
  const [busy, setBusy] = useState(false)
  const reset = (): void => {
    setHtml('')
    setParsed(null)
    setSelected([])
    void ipcManager.invoke('scraper:dlsite-source-cancel', gameId)
    close()
  }
  const parse = async (): Promise<void> => {
    setBusy(true)
    try {
      const result = await ipcManager.invoke('scraper:dlsite-source-parse', gameId, html)
      setHtml('')
      setParsed(result)
      setSelected([])
    } catch (error) {
      toast.error(String(error))
    } finally {
      setBusy(false)
    }
  }
  const save = async (): Promise<void> => {
    setBusy(true)
    try {
      const failed = await ipcManager.invoke(
        'scraper:dlsite-source-update',
        gameId,
        selected,
        strategy
      )
      if (failed.length)
        toast.warning(
          t('detail.manage.dlsiteImageFailed', {
            fields: failed.join(', '),
            defaultValue:
              'Some images failed to download: {{fields}}. Existing images were retained.'
          })
        )
      else toast.success(t('updater.notifications.success'))
      reset()
    } catch (error) {
      toast.error(String(error))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog open={open}>
      <DialogContent onClose={reset} className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {t('detail.manage.dlsiteSource', { defaultValue: 'Update from DLsite source' })}
          </DialogTitle>
          <DialogDescription>
            {parsed
              ? `${parsed.metadata.name} (${parsed.id})`
              : t('detail.manage.dlsitePaste', {
                  defaultValue: 'Paste the complete DLsite work page HTML.'
                })}
          </DialogDescription>
        </DialogHeader>
        {!parsed ? (
          <Textarea
            value={html}
            onChange={(event) => setHtml(event.target.value)}
            className="h-64"
          />
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {fields.map((field) => (
                <label key={field} className="flex items-center gap-2">
                  <Checkbox
                    checked={selected.includes(field)}
                    onCheckedChange={(checked) =>
                      setSelected((current) =>
                        checked ? [...current, field] : current.filter((item) => item !== field)
                      )
                    }
                  />
                  {t(`updater.fields.${field}`, {
                    defaultValue: t(`detail.overview.information.fields.${field}`, {
                      defaultValue: field
                    })
                  })}
                </label>
              ))}
            </div>
            <Select
              value={strategy}
              onValueChange={(value) => setStrategy(value as typeof strategy)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(['replace', 'merge', 'append'] as const).map((value) => (
                  <SelectItem key={value} value={value}>
                    {t(`updater.dialog.${value}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={reset} disabled={busy}>
            {t('updater.dialog.cancel')}
          </Button>
          <Button
            onClick={parsed ? save : parse}
            disabled={busy || (parsed ? !selected.length : !html.trim())}
          >
            {parsed
              ? t('updater.dialog.update')
              : t('detail.manage.dlsiteNext', { defaultValue: 'Next' })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
