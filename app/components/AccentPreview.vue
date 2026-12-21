<script setup lang="ts">
const { color } = defineProps<{ color: string }>()

const variants = computed(() => accessibleAccents(color))
const samples = computed(() => [
  { accent: variants.value?.light, contrast: '#ffffff', icon: 'i-lucide-sun', mode: 'light' as const },
  { accent: variants.value?.dark, contrast: '#000000', icon: 'i-lucide-moon', mode: 'dark' as const },
])
</script>

<template>
  <div class="accent-samples" aria-hidden="true">
    <div
      v-for="sample in samples"
      :key="sample.mode"
      class="accent-sample"
      :class="`accent-sample-${sample.mode}`"
      :style="{ '--sample': sample.accent, '--sample-contrast': sample.contrast }"
    >
      <span class="accent-sample-mode">
        <UIcon :name="sample.icon" class="size-3.5" />
        {{ $t(`theme.${sample.mode}`) }}
      </span>
      <span class="accent-sample-word" lang="es">hola</span>
      <span class="accent-sample-progress"><i /></span>
      <span class="accent-sample-button">{{ $t('study.reveal') }}</span>
    </div>
  </div>
</template>
