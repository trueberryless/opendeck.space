<script setup lang="ts">
const NAME = 'Apps on the AT Protocol'
const RING = 'did:plc:pbjvqaziagcyv2vqodldn5op/3n4wyjs5icr25'
const FROM = encodeURIComponent('https://opendeck.space/')
</script>

<template>
  <nav
    class="text-muted flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm"
    :aria-label="$t('footer.webring', { name: NAME })"
  >
    <a :href="`https://webring.space/go/${RING}/prev?from=${FROM}`" class="hover:text-accent flex items-center gap-1">
      <UIcon name="i-lucide-arrow-left" class="size-4 rtl:-scale-x-100" aria-hidden="true" />
      {{ $t('footer.previousSite') }}
    </a>
    <a :href="`https://webring.space/ring/${RING}`" class="hover:text-accent" dir="ltr">{{ NAME }}</a>
    <a :href="`https://webring.space/go/${RING}/next?from=${FROM}`" class="hover:text-accent flex items-center gap-1">
      {{ $t('footer.nextSite') }}
      <UIcon name="i-lucide-arrow-right" class="size-4 rtl:-scale-x-100" aria-hidden="true" />
    </a>
  </nav>
</template>
