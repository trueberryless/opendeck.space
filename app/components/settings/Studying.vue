<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { DEFAULT_PREFS } from '~/composables/useProfile'
import { formatShortTerm, SHORT_TERM_PRESET_KEYS, type ShortTermChoice } from '~/utils/fsrs'
import {
  AUTO_SPEAK_MODES,
  SPEECH_RATES,
  uniqueSpeechLanguages,
  type AutoSpeakMode,
  type SpeechRate,
} from '~/utils/speech'

const DEFAULT_NEW_CARDS_PER_DAY = 20
const MAX_NEW_CARDS_PER_DAY = 100

const { t } = useI18n()
const { loaded, prefs, savePref } = usePrefSettings()

const shortTermIntervals = computed<ShortTermChoice>({
  get: () => prefs.value?.shortTermIntervals ?? 'auto',
  set: (value) => void savePref({ shortTermIntervals: value }),
})
const newCardLimitEnabled = computed({
  get: () => prefs.value?.newCardsPerDay !== undefined,
  set: (value: boolean) => void savePref({ newCardsPerDay: value ? DEFAULT_NEW_CARDS_PER_DAY : undefined }),
})
const newCardsPerDay = ref(prefs.value?.newCardsPerDay ?? DEFAULT_NEW_CARDS_PER_DAY)
watch(
  () => prefs.value?.newCardsPerDay,
  (value) => (newCardsPerDay.value = value ?? DEFAULT_NEW_CARDS_PER_DAY),
)
const persistNewCardsPerDay = useDebounceFn((value: number) => void savePref({ newCardsPerDay: value }), 400)
watch(newCardsPerDay, (value) => {
  if (newCardLimitEnabled.value && value !== prefs.value?.newCardsPerDay) persistNewCardsPerDay(value)
})
const intervalItems = computed(() => [
  { value: 'auto', label: t('shortTerm.auto'), description: t('shortTerm.autoHelp') },
  ...SHORT_TERM_PRESET_KEYS.map((p) => ({
    value: p,
    label: t(`shortTerm.presets.${p}`),
    description: formatShortTerm(p),
  })),
])

const breakReminders = computed({
  get: () => prefs.value?.breakReminders ?? DEFAULT_PREFS.breakReminders,
  set: (value: boolean) => void savePref({ breakReminders: value }),
})

const { supported: speechSupported } = useSpeech()
const autoSpeak = computed<AutoSpeakMode>({
  get: () => prefs.value?.autoSpeak ?? DEFAULT_PREFS.autoSpeak,
  set: (value) => void savePref({ autoSpeak: value }),
})
const autoSpeakItems = computed(() => AUTO_SPEAK_MODES.map((m) => ({ value: m, label: t(`speech.autoModes.${m}`) })))
const speechRate = computed<SpeechRate>({
  get: () => prefs.value?.speechRate ?? DEFAULT_PREFS.speechRate,
  set: (value) => void savePref({ speechRate: value }),
})
const speechRateItems = computed(() =>
  (Object.keys(SPEECH_RATES) as SpeechRate[]).map((r) => ({ value: r, label: t(`speech.rates.${r}`) })),
)
const decks = useDecks()
const deckLanguages = ref<string[]>([])

async function loadDeckLanguages() {
  try {
    const mine = await decks.listMyDecks()
    deckLanguages.value = uniqueSpeechLanguages(mine.flatMap((d) => [d.value.targetLang, d.value.sourceLang]))
  } catch (err) {
    console.error('[opendeck] failed to load deck languages', err)
  }
}

onMounted(() => void loadDeckLanguages())
</script>

<template>
  <div class="settings-panel">
    <section class="settings-section" aria-labelledby="settings-studying">
      <h2 id="settings-studying" class="settings-heading">{{ $t('settings.studying') }}</h2>
      <div class="space-y-2">
        <URadioGroup
          v-model="shortTermIntervals"
          :items="intervalItems"
          variant="card"
          :disabled="!loaded"
          :ui="{ legend: 'mb-2 text-sm font-medium' }"
        >
          <template #legend>
            {{ $t('shortTerm.title') }}
            <span class="text-muted mt-1 block text-sm font-normal">
              {{ $t('shortTerm.help') }}
            </span>
          </template>
        </URadioGroup>
      </div>
      <div class="settings-group">
        <SettingsRow
          v-model="newCardLimitEnabled"
          :title="$t('settings.newCardLimit')"
          :description="$t('settings.newCardLimitBody')"
          :disabled="!loaded"
        >
          <UFormField
            v-if="newCardLimitEnabled"
            :label="$t('settings.newCardsPerDay')"
            :hint="String(newCardsPerDay)"
            :ui="{ container: 'mt-3' }"
          >
            <USlider
              v-model="newCardsPerDay"
              :aria-label="$t('settings.newCardsPerDay')"
              :min="1"
              :max="MAX_NEW_CARDS_PER_DAY"
              :step="1"
            />
          </UFormField>
        </SettingsRow>
        <SettingsRow
          v-model="breakReminders"
          :title="$t('settings.breakReminders')"
          :description="$t('settings.breakRemindersBody')"
          :disabled="!loaded"
        />
      </div>
    </section>

    <section class="settings-section" aria-labelledby="settings-speech">
      <h2 id="settings-speech" class="settings-heading">{{ $t('speech.title') }}</h2>
      <ClientOnly>
        <p class="text-muted text-sm">{{ speechSupported ? $t('speech.intro') : $t('speech.unsupported') }}</p>
        <template v-if="speechSupported">
          <div class="settings-group">
            <SettingsRow :title="$t('speech.auto')" :description="$t('speech.autoHelp')">
              <template #control="{ describedBy, labelId }">
                <USelect
                  v-model="autoSpeak"
                  :items="autoSpeakItems"
                  :disabled="!loaded"
                  class="w-56"
                  :aria-describedby="describedBy"
                  :aria-labelledby="labelId"
                />
              </template>
            </SettingsRow>
            <SettingsRow :title="$t('speech.rate')">
              <template #control="{ labelId }">
                <USelect
                  v-model="speechRate"
                  :items="speechRateItems"
                  :disabled="!loaded"
                  class="w-56"
                  :aria-labelledby="labelId"
                />
              </template>
            </SettingsRow>
          </div>
          <div v-if="deckLanguages.length" class="space-y-3">
            <div>
              <p class="text-sm font-medium">{{ $t('speech.voices') }}</p>
              <p class="text-muted text-sm">{{ $t('speech.voicesHelp') }}</p>
            </div>
            <VoicePicker v-for="lang in deckLanguages" :key="lang" :lang="lang" />
          </div>
        </template>
      </ClientOnly>
    </section>
  </div>
</template>
