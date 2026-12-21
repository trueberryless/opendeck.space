<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { OFFLINE_MODES, type OfflineMode } from '~/composables/useOfflineDecks'
import { DEFAULT_REMINDER_DAYS, DEFAULT_REMINDER_HOUR } from '~~/shared/reminders'

const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']

const { t, locale } = useI18n()
const toast = useToast()
const { prefs, savePref } = usePrefSettings()
const { available: installAvailable, installed } = useInstallApp()

const offlineDecks = useOfflineDecks()
const offlineMode = computed({
  get: () => offlineDecks.mode.value,
  set: (value: OfflineMode) => void offlineDecks.setMode(value),
})
const offlineItems = computed(() =>
  OFFLINE_MODES.map((m) => ({ value: m, label: t(`offline.modes.${m}`), description: t(`offline.modeHints.${m}`) })),
)
const storageUsed = computed(() => {
  const bytes = offlineDecks.usage.value
  if (bytes === null) return null
  const format = new Intl.NumberFormat(locale.value, { style: 'unit', unit: 'megabyte', maximumFractionDigits: 1 })
  return format.format(bytes / 1_000_000)
})

onMounted(() => void offlineDecks.measure())

const reminderEnabled = computed({
  get: () => prefs.value?.reminderEnabled ?? false,
  set: (value: boolean) => void toggleReminders(value),
})
const reminderHour = computed({
  get: () => prefs.value?.reminderHour ?? DEFAULT_REMINDER_HOUR,
  set: (value: number) => void savePref({ reminderHour: value }),
})
const hourItems = computed(() => {
  const format = new Intl.DateTimeFormat(locale.value, { hour: 'numeric', minute: '2-digit' })
  return Array.from({ length: 24 }, (_, hour) => ({ value: hour, label: format.format(new Date(2000, 0, 1, hour)) }))
})
const shortcutsEnabled = useShortcutsEnabled()
const shortcutHelp = useShortcutHelp()
const reminderDays = computed(() => prefs.value?.reminderDays ?? DEFAULT_REMINDER_DAYS)
function toggleDay(day: number) {
  const set = new Set(reminderDays.value)
  if (set.has(day)) set.delete(day)
  else set.add(day)
  void savePref({ reminderDays: [...set].sort((a, b) => a - b) })
}

async function toggleReminders(enable: boolean) {
  if (enable) {
    const ok = await requestNotificationPermission()
    if (!ok) {
      toast.add({
        title: t('settings.notifBlockedTitle'),
        description: t('settings.notifBlockedBody'),
        color: 'warning',
      })
      return
    }
  }
  await savePref({ reminderEnabled: enable })
}
</script>

<template>
  <div class="settings-panel">
    <section class="settings-section" aria-labelledby="settings-language">
      <h2 id="settings-language" class="settings-heading">{{ $t('settings.language') }}</h2>
      <div class="settings-group">
        <SettingsRow>
          <template #description>
            <p class="text-muted text-sm text-pretty">
              {{ $t('settings.languageHint') }}
              <NuxtLink to="/translations" class="text-(--accent) underline underline-offset-4 hover:opacity-80">
                {{ $t('translations.settingsLink') }}
              </NuxtLink>
            </p>
          </template>
          <template #control><LocaleSwitcher /></template>
        </SettingsRow>
      </div>
    </section>

    <section class="settings-section" aria-labelledby="settings-notifications">
      <h2 id="settings-notifications" class="settings-heading">{{ $t('settings.notifications') }}</h2>
      <div class="settings-group">
        <SettingsRow
          v-model="reminderEnabled"
          :title="$t('settings.remindersTitle')"
          :description="$t('settings.remindersBody')"
        />
        <template v-if="reminderEnabled">
          <SettingsRow :title="$t('settings.reminderTime')">
            <template #control="{ labelId }">
              <USelect v-model="reminderHour" :items="hourItems" class="w-40" :aria-labelledby="labelId" />
            </template>
          </SettingsRow>
          <SettingsRow :title="$t('settings.days')">
            <template #control="{ labelId }">
              <div class="flex flex-wrap gap-1" role="group" :aria-labelledby="labelId">
                <UButton
                  v-for="(day, i) in WEEKDAYS"
                  :key="i"
                  :aria-pressed="reminderDays.includes(i)"
                  :label="$t(`settings.weekdays.${day}`)"
                  size="sm"
                  :color="reminderDays.includes(i) ? 'primary' : 'neutral'"
                  :variant="reminderDays.includes(i) ? 'solid' : 'subtle'"
                  @click="toggleDay(i)"
                />
              </div>
            </template>
          </SettingsRow>
        </template>
      </div>
    </section>

    <section class="settings-section" aria-labelledby="settings-offline">
      <h2 id="settings-offline" class="settings-heading">{{ $t('offline.title') }}</h2>
      <URadioGroup
        v-model="offlineMode"
        :items="offlineItems"
        variant="card"
        :ui="{ legend: 'mb-2 text-sm font-medium' }"
      >
        <template #legend>
          {{ $t('offline.keepLabel') }}
          <span class="text-muted mt-1 block text-sm font-normal">{{ $t('offline.help') }}</span>
        </template>
      </URadioGroup>
      <p v-if="storageUsed" class="text-muted text-xs">{{ $t('offline.storage', { size: storageUsed }) }}</p>
    </section>

    <section class="settings-section settings-keyboard" aria-labelledby="settings-keyboard">
      <h2 id="settings-keyboard" class="settings-heading">{{ $t('settings.keyboard') }}</h2>
      <ClientOnly>
        <div class="settings-group">
          <SettingsRow
            v-model="shortcutsEnabled"
            :title="$t('shortcuts.singleKey')"
            :description="$t('shortcuts.singleKeyHint')"
          />
          <SettingsRow :title="$t('shortcuts.title')" :description="$t('shortcuts.description')">
            <template #control>
              <UButton
                :label="$t('settings.showShortcuts')"
                icon="i-lucide-keyboard"
                color="neutral"
                variant="subtle"
                aria-keyshortcuts="? Control+/ Meta+/"
                @click="shortcutHelp = true"
              />
            </template>
          </SettingsRow>
        </div>
        <template #fallback>
          <div class="settings-group settings-group-skeleton" style="--rows: 2" aria-hidden="true" />
        </template>
      </ClientOnly>
    </section>

    <ClientOnly>
      <section v-if="installAvailable || installed" class="settings-section" aria-labelledby="settings-install">
        <h2 id="settings-install" class="settings-heading">{{ $t('install.section') }}</h2>
        <div class="settings-group">
          <SettingsRow
            :title="installed ? $t('install.installed') : $t('install.title')"
            :description="$t('install.body')"
          >
            <template #control>
              <InstallAppButton v-if="!installed" />
              <UIcon v-else name="i-lucide-circle-check" class="text-accent size-5" aria-hidden="true" />
            </template>
          </SettingsRow>
        </div>
      </section>
    </ClientOnly>
  </div>
</template>
