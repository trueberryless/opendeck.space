<script setup lang="ts">
const colorMode = useColorMode()
const id = useId()

const THEMES = [
  { icon: 'i-lucide-monitor', value: 'system' },
  { icon: 'i-lucide-sun', value: 'light' },
  { icon: 'i-lucide-moon', value: 'dark' },
] as const
</script>

<template>
  <div class="theme-options" role="radiogroup" :aria-label="$t('settings.theme')">
    <label
      v-for="theme in THEMES"
      :key="theme.value"
      class="theme-option"
      :class="{ 'theme-option-active': colorMode.preference === theme.value }"
    >
      <input
        type="radio"
        class="sr-only"
        :name="id"
        :value="theme.value"
        :checked="colorMode.preference === theme.value"
        :aria-label="$t(`theme.${theme.value}`)"
        @change="colorMode.preference = theme.value"
      />
      <span class="theme-preview" :class="`theme-preview-${theme.value}`" aria-hidden="true">
        <ThemePreview v-if="theme.value !== 'dark'" class="theme-layer-light" />
        <ThemePreview v-if="theme.value !== 'light'" class="theme-layer-dark" />
      </span>
      <span class="theme-option-name">
        <span class="inline-flex min-w-0 items-center gap-1.5">
          <UIcon :name="theme.icon" class="text-muted size-3.5 shrink-0 max-md:hidden" aria-hidden="true" />
          <span class="truncate">{{ $t(`theme.${theme.value}`) }}</span>
        </span>
        <UIcon name="i-lucide-circle-check" class="theme-option-check" aria-hidden="true" />
      </span>
    </label>
  </div>
</template>
