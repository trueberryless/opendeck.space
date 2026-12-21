<script setup lang="ts">
const model = defineModel<boolean>()
const {
  description,
  disabled = false,
  title,
} = defineProps<{
  description?: string
  disabled?: boolean
  title?: string
}>()
const slots = defineSlots<{
  control?: (props: { describedBy: string | undefined; labelId: string }) => unknown
  default?: () => unknown
  description?: () => unknown
}>()
const id = useId()
const describedBy = computed(() => (description ? `${id}-description` : undefined))
</script>

<template>
  <div class="space-y-4 p-4">
    <div class="settings-row">
      <div>
        <p v-if="slots.control && title" :id="`${id}-title`" class="font-medium">{{ title }}</p>
        <label v-else-if="title" :for="id" class="font-medium">{{ title }}</label>
        <p v-if="description" :id="describedBy" class="text-muted text-sm text-pretty">{{ description }}</p>
        <slot name="description" />
      </div>
      <div class="settings-row-control">
        <slot name="control" :described-by="describedBy" :label-id="`${id}-title`">
          <USwitch :id="id" v-model="model" :disabled="disabled" :aria-describedby="describedBy" />
        </slot>
      </div>
    </div>
    <slot />
  </div>
</template>
