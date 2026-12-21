import { useI18n } from 'vue-i18n'
import { DEFAULT_PREFS } from '~/composables/useProfile'
import type { OpenDeckPrefs, ShowTo } from '~/utils/records'

export function usePrefSettings() {
  const { t } = useI18n()
  const toast = useToast()
  const { prefs, loaded, save } = useProfile()

  async function savePref(patch: Partial<OpenDeckPrefs>) {
    try {
      await save(patch)
    } catch (err) {
      toast.add({ title: t('settings.saveError'), description: String(err), color: 'error' })
    }
  }

  function prefShowTo(key: 'showDecksOnProfile' | 'showFollowsOnProfile') {
    return computed<ShowTo>({
      get: () => ((prefs.value?.[key] ?? DEFAULT_PREFS[key]) ? 'everyone' : 'me'),
      set: (value) => void savePref({ [key]: value === 'everyone' }),
    })
  }

  return { loaded, prefs, prefShowTo, savePref }
}
