<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { DEFAULT_PREFS } from '~/composables/useProfile'
import { CREDIT_STYLES, creditsFor, type CreditStyle } from '~/utils/credits'
import type { OpenDeckPrefs, ShowTo } from '~/utils/records'
import { TIER_STYLES, type TierStyle } from '~/utils/tiers'

const { t } = useI18n()
const { loaded, prefs, prefShowTo, savePref } = usePrefSettings()
const { supported } = useSpacesSupport()
const authUser = useAuthUser()

const showDecks = prefShowTo('showDecksOnProfile')
const showFollows = prefShowTo('showFollowsOnProfile')

const motivation = useMotivation()
const showStats = computed<ShowTo>({
  get: () => motivation.showStats.value,
  set: (value) => void updatePublished({ showStats: value }),
})
const showTier = computed<ShowTo>({
  get: () => motivation.showTier.value,
  set: (value) => void updatePublished({ showTier: value }),
})
const tierStyle = computed<TierStyle>({
  get: () => motivation.tierStyle.value,
  set: (value) => void savePref({ tierStyle: value }),
})
const tierStyleItems = computed(() =>
  TIER_STYLES.map((style) => ({
    value: style,
    label: t(`settings.tierStyles.${style}`),
    description: t(`settings.tierStyleHints.${style}`),
  })),
)
const showMotivation = computed<ShowTo>({
  get: () => motivation.showMotivation.value,
  set: (value) => void updatePublished({ showMotivation: value }),
})
const motivationLocked = computed<ShowTo[]>(() => (showTier.value === 'everyone' ? [] : ['everyone']))

const hasCredits = computed(() => Boolean(authUser.value && creditsFor(authUser.value.did).length))
const showCredits = computed<ShowTo>({
  get: () => prefs.value?.showCredits ?? DEFAULT_PREFS.showCredits,
  set: (value) => void savePref({ showCredits: value }),
})
const creditStyle = computed<CreditStyle>({
  get: () => prefs.value?.creditStyle ?? DEFAULT_PREFS.creditStyle,
  set: (value) => void savePref({ creditStyle: value }),
})
const creditStyleItems = computed(() =>
  CREDIT_STYLES.map((style) => ({
    value: style,
    label: t(`settings.creditStyles.${style}`),
    description: t(`settings.creditStyleHints.${style}`),
  })),
)

async function updatePublished(patch: Partial<OpenDeckPrefs>) {
  await savePref(patch)
  const needsStats = patch.showStats === 'everyone' && !useStats().stats.value
  if (motivation.summary.value && !needsStats) await motivation.publish()
  else await motivation.refresh()
}

const defaultPrivate = computed({
  get: () => (prefs.value?.defaultVisibility ?? (supported.value ? 'private' : 'public')) === 'private',
  set: (value: boolean) => void savePref({ defaultVisibility: value ? 'private' : 'public' }),
})
</script>

<template>
  <div class="settings-panel">
    <section class="settings-section" aria-labelledby="settings-privacy">
      <h2 id="settings-privacy" class="settings-heading">{{ $t('settings.privacy') }}</h2>
      <p class="text-muted text-sm">{{ $t('settings.privacyIntro') }}</p>
      <UAlert
        icon="i-lucide-globe"
        color="neutral"
        variant="subtle"
        :title="$t('settings.publicNoticeTitle')"
        :description="$t('settings.publicNoticeBody')"
      />
      <div class="settings-group">
        <SettingsRow
          v-if="supported"
          v-model="defaultPrivate"
          :title="$t('settings.defaultPrivateTitle')"
          :description="$t('settings.defaultPrivateBody')"
        />
        <VisibilityRow
          v-model="showDecks"
          :options="['me', 'everyone']"
          :title="$t('settings.showDecks')"
          :description="$t('settings.showDecksBody')"
        />
        <VisibilityRow
          v-model="showFollows"
          :options="['me', 'everyone']"
          :title="$t('settings.showFollows')"
          :description="$t('settings.showFollowsBody')"
        />
      </div>
    </section>

    <section class="settings-section" aria-labelledby="settings-progress">
      <h2 id="settings-progress" class="settings-heading">{{ $t('settings.progress') }}</h2>
      <p class="text-muted text-sm">{{ $t('settings.motivationIntro') }}</p>
      <div class="settings-group">
        <VisibilityRow
          v-model="showStats"
          :title="$t('settings.showStats')"
          :description="$t('settings.showStatsBody')"
          :disabled="!loaded"
        />
        <VisibilityRow
          v-model="showTier"
          :title="$t('settings.showTier')"
          :description="$t('settings.showTierBody')"
          :disabled="!loaded"
        >
          <URadioGroup
            v-if="showTier !== 'nobody'"
            v-model="tierStyle"
            :items="tierStyleItems"
            :legend="$t('settings.tierStyle')"
            variant="card"
            :disabled="!loaded"
            :ui="{ legend: 'mb-2 text-sm font-medium' }"
          />
        </VisibilityRow>
        <VisibilityRow
          v-model="showMotivation"
          :title="$t('settings.motivationTitle')"
          :description="$t('settings.motivationBody')"
          :locked="motivationLocked"
          :locked-hint="$t('settings.motivationNeedsTier')"
          :disabled="!loaded"
        />
      </div>
    </section>

    <section v-if="hasCredits" class="settings-section" aria-labelledby="settings-credits">
      <h2 id="settings-credits" class="settings-heading">{{ $t('roles.title') }}</h2>
      <div class="settings-group">
        <VisibilityRow
          v-model="showCredits"
          :title="$t('settings.showCredits')"
          :description="$t('settings.creditIntro')"
          :disabled="!loaded"
        >
          <URadioGroup
            v-if="showCredits !== 'nobody'"
            v-model="creditStyle"
            :items="creditStyleItems"
            :legend="$t('settings.creditStyle')"
            variant="card"
            :disabled="!loaded"
            :ui="{ legend: 'mb-2 text-sm font-medium' }"
          />
        </VisibilityRow>
      </div>
    </section>
  </div>
</template>
