<script setup lang="ts">
const { accent, setAccent } = useAccent()
const { savePref } = usePrefSettings()

const accentModel = computed({
  get: () => accent.value,
  set: (value: string) => {
    setAccent(value)
    void savePref({ accentColor: value })
  },
})
</script>

<template>
  <div class="settings-panel">
    <section class="settings-section" aria-labelledby="settings-theme">
      <div class="space-y-1">
        <h2 id="settings-theme" class="settings-heading">{{ $t('settings.theme') }}</h2>
        <p class="text-muted text-sm text-pretty">{{ $t('settings.savedOnDevice') }}</p>
      </div>
      <ClientOnly>
        <ThemePicker />
        <template #fallback>
          <div class="theme-options" aria-hidden="true">
            <div v-for="n in 3" :key="n" class="theme-option">
              <div class="theme-preview bg-muted animate-pulse" />
              <div class="theme-option-name"><span class="bg-muted h-4 w-14 animate-pulse rounded" /></div>
            </div>
          </div>
        </template>
      </ClientOnly>
    </section>

    <section class="settings-section" aria-labelledby="settings-accent">
      <div class="space-y-1">
        <h2 id="settings-accent" class="settings-heading">{{ $t('settings.accentColor') }}</h2>
        <p class="text-muted text-sm text-pretty">{{ $t('settings.accentHint') }}</p>
      </div>
      <AccentPicker v-model="accentModel" role="group" aria-labelledby="settings-accent" />
    </section>
  </div>
</template>
