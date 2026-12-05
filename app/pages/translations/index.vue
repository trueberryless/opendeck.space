<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { DASHBOARD_URL, REPO_URL, SOURCE_LANGUAGE } from '~~/shared/translations'

const { t, te } = useI18n()
const { current } = useLocale()
const { list } = useStarterPacks()
useHead(() => ({ title: `${t('translations.title')} | OpenDeck` }))

const packs = list()

function languageName(code: string): string {
  return LOCALES.find((l) => l.code === code)?.name ?? (te(`languages.${code}`) ? t(`languages.${code}`) : code)
}

const rows = computed(() => {
  const codes = [...new Set([...LOCALES.map((l) => l.code), ...packs.flatMap((p) => p.languages)])]
  return codes
    .map((code) => {
      const available = packs.filter((p) => p.languages.includes(code))
      return {
        code,
        name: languageName(code),
        original: isOriginalLanguage(code),
        ui: LOCALES.some((l) => l.code === code) ? reviewShare(['ui'], code) : undefined,
        packs: available.length
          ? reviewShare(
              available.map((p) => p.id),
              code,
            )
          : undefined,
      }
    })
    .sort((a, b) =>
      a.code === SOURCE_LANGUAGE ? -1 : b.code === SOURCE_LANGUAGE ? 1 : a.name.localeCompare(b.name, current.value),
    )
})

const columns = computed(
  () =>
    [
      { id: 'ui', label: t('translations.interface') },
      { id: 'packs', label: t('translations.packs') },
    ] as const,
)

const credits = translationCredits()

function scopeName(scope: string): string {
  return scope === 'ui' ? t('translations.interface') : t(`packs.${scope}.name`)
}

const reviewLink = computed(() => reviewRoute(isOriginalLanguage(current.value) ? undefined : current.value))
const guideUrl = `${REPO_URL}/blob/main/CONTRIBUTING.md#checking-translations`
const linkClass = 'text-(--accent) underline underline-offset-4 hover:opacity-80'
</script>

<template>
  <div class="max-w-3xl py-8">
    <h1 class="mb-4 text-3xl font-bold tracking-tight text-neutral-900 dark:text-white">
      {{ $t('translations.title') }}
    </h1>
    <p class="mb-6 leading-relaxed text-neutral-700 dark:text-neutral-300">{{ $t('translations.intro') }}</p>

    <h2 class="mt-10 mb-4 text-xl font-semibold tracking-tight text-neutral-900 dark:text-white">
      {{ $t('translations.codeTitle') }}
    </h2>
    <i18n-t keypath="translations.codeBody" tag="p" class="mb-6 leading-relaxed text-neutral-700 dark:text-neutral-300">
      <template #link>
        <a :href="REPO_URL" target="_blank" rel="noopener noreferrer" :class="linkClass">GitHub</a>
      </template>
    </i18n-t>

    <h2 class="mt-10 mb-4 text-xl font-semibold tracking-tight text-neutral-900 dark:text-white">
      {{ $t('translations.draftTitle') }}
    </h2>
    <p class="mb-4 leading-relaxed text-neutral-700 dark:text-neutral-300">{{ $t('translations.draftBody') }}</p>
    <p class="mb-6 leading-relaxed text-neutral-700 dark:text-neutral-300">{{ $t('translations.draftBody2') }}</p>

    <section id="help" class="border-default bg-muted mt-10 rounded-lg border p-5">
      <h2 class="mb-2 text-lg font-semibold tracking-tight text-neutral-900 dark:text-white">
        {{ $t('translations.helpTitle') }}
      </h2>
      <p class="mb-4 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
        {{ $t('translations.helpBody') }}
      </p>
      <div class="flex flex-wrap gap-2">
        <UButton :to="reviewLink" icon="i-lucide-badge-check" :label="$t('translations.reviewAction')" size="sm" />
        <UButton
          :to="DASHBOARD_URL"
          target="_blank"
          icon="i-lucide-chart-bar"
          :label="$t('translations.dashboardAction')"
          color="neutral"
          variant="subtle"
          size="sm"
        />
        <UButton
          :to="guideUrl"
          target="_blank"
          icon="i-lucide-book-open"
          :label="$t('translations.guideAction')"
          color="neutral"
          variant="ghost"
          size="sm"
        />
      </div>
    </section>

    <h2 id="status" class="mt-10 mb-4 text-xl font-semibold tracking-tight text-neutral-900 dark:text-white">
      {{ $t('translations.statusTitle') }}
    </h2>
    <div class="border-default hidden rounded-lg border sm:block">
      <table class="w-full text-sm">
        <thead class="bg-muted text-start">
          <tr>
            <th scope="col" class="p-3 text-start font-medium">{{ $t('translations.language') }}</th>
            <th v-for="column in columns" :key="column.id" scope="col" class="p-3 text-start font-medium">
              {{ column.label }}
            </th>
          </tr>
        </thead>
        <tbody class="divide-default divide-y">
          <tr
            v-for="row in rows"
            :key="row.code"
            :aria-current="row.code === current ? 'true' : undefined"
            :class="row.code === current ? 'bg-elevated' : ''"
          >
            <th scope="row" class="p-3 text-start font-medium">
              <span :lang="langAttr(row.code)">{{ row.name }}</span>
              <span class="text-muted ms-2 text-xs font-normal">{{ row.code }}</span>
            </th>
            <td v-for="column in columns" :key="column.id" class="p-3">
              <TranslationShare :share="row[column.id]" :original="row.original" />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <ul class="border-default divide-default divide-y rounded-lg border sm:hidden">
      <li
        v-for="row in rows"
        :key="row.code"
        :aria-current="row.code === current ? 'true' : undefined"
        class="p-3"
        :class="row.code === current ? 'bg-elevated' : ''"
      >
        <p class="mb-2 text-sm font-medium">
          <span :lang="langAttr(row.code)">{{ row.name }}</span>
          <span class="text-muted ms-2 text-xs font-normal">{{ row.code }}</span>
        </p>
        <dl class="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5 text-sm">
          <template v-for="column in columns" :key="column.id">
            <dt class="text-muted text-xs">{{ column.label }}</dt>
            <dd><TranslationShare :share="row[column.id]" :original="row.original" /></dd>
          </template>
        </dl>
      </li>
    </ul>

    <section id="credits" class="mt-10">
      <h2 class="mb-2 text-xl font-semibold tracking-tight text-neutral-900 dark:text-white">
        {{ $t('translations.creditsTitle') }}
      </h2>
      <p class="mb-4 leading-relaxed text-neutral-700 dark:text-neutral-300">{{ $t('translations.creditsBody') }}</p>
      <ul v-if="credits.length" class="grid gap-3 sm:grid-cols-2">
        <li v-for="person in credits" :key="person.github" class="border-default rounded-lg border p-4">
          <div class="flex items-center gap-3">
            <UAvatar
              :src="`https://github.com/${person.github}.png?size=96`"
              :alt="creditName(person) ?? person.github"
              loading="lazy"
              size="lg"
            />
            <div class="min-w-0 flex-1">
              <p class="truncate font-semibold text-neutral-900 dark:text-white">
                {{ creditName(person) ?? `@${person.github}` }}
              </p>
              <a
                v-if="creditName(person)"
                :href="`https://github.com/${person.github}`"
                target="_blank"
                rel="noopener noreferrer"
                class="text-muted block truncate text-sm hover:underline"
                >@{{ person.github }}</a
              >
            </div>
            <a
              v-if="person.did"
              :href="`https://bsky.app/profile/${person.did}`"
              target="_blank"
              rel="noopener noreferrer"
              class="text-muted hover:text-highlighted -me-2 grid size-8 shrink-0 place-items-center rounded-md transition-colors"
              :aria-label="$t('translations.onBluesky', { name: creditName(person) ?? person.github })"
              :title="$t('translations.onBluesky', { name: creditName(person) ?? person.github })"
            >
              <UIcon name="i-opendeck-bluesky" class="size-4" aria-hidden="true" />
            </a>
          </div>
          <ul class="mt-4 space-y-3">
            <li v-for="language in person.languages" :key="language.code">
              <p class="text-sm">
                <span :lang="langAttr(language.code)" class="font-medium">{{ languageName(language.code) }}</span>
                <span class="text-muted">
                  ·
                  {{
                    language.fluency === 'native' ? $t('translations.review.native') : $t('translations.fluentSpeaker')
                  }}
                </span>
              </p>
              <div class="mt-1.5 flex flex-wrap gap-1.5">
                <UBadge
                  v-for="scope in language.scopes"
                  :key="scope"
                  :label="scopeName(scope)"
                  :icon="scope === 'ui' ? 'i-lucide-app-window' : 'i-lucide-layers'"
                  color="neutral"
                  variant="soft"
                  size="sm"
                />
              </div>
            </li>
          </ul>
        </li>
      </ul>
      <p v-else class="border-default text-muted rounded-lg border border-dashed p-4 text-sm">
        {{ $t('translations.creditsEmpty') }}
      </p>
    </section>
  </div>
</template>
