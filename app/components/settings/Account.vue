<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const toast = useToast()
const authUser = useAuthUser()
const me = useMe()
const { supported } = useSpacesSupport()
const { running: deletingAll, done: deletedCount, total: deleteTotal, deleteAll } = useDeleteAllData()

async function deleteAllData() {
  try {
    await deleteAll()
  } catch (err) {
    toast.add({ title: t('settings.deleteAllError'), description: String(err), color: 'error' })
  }
}
</script>

<template>
  <div class="settings-panel">
    <section class="settings-section" aria-labelledby="settings-account">
      <h2 id="settings-account" class="settings-heading">{{ $t('settings.account') }}</h2>
      <div class="settings-group">
        <div class="settings-row p-4">
          <div class="flex min-w-0 items-center gap-3">
            <UAvatar :src="me?.avatar" :alt="me?.handle" size="lg" />
            <div class="min-w-0">
              <p class="truncate font-medium">{{ me?.displayName || me?.handle }}</p>
              <p class="text-muted truncate text-sm">@{{ authUser?.handle || me?.handle }}</p>
            </div>
          </div>
          <div class="settings-row-control">
            <UButton
              :label="$t('common.signOut')"
              icon="i-lucide-log-out"
              color="neutral"
              variant="subtle"
              @click="signOut"
            />
          </div>
        </div>
        <p class="text-muted p-4 text-xs break-all">{{ authUser?.did }}</p>
        <p class="text-muted p-4 text-sm">
          {{ $t('settings.spacesLabel') }}
          <span :class="supported ? 'text-accent font-medium' : ''">{{
            supported === null ? $t('common.checking') : supported ? $t('common.available') : $t('common.notAvailable')
          }}</span>
        </p>
      </div>
    </section>

    <section class="settings-section" aria-labelledby="settings-danger">
      <h2 id="settings-danger" class="settings-heading text-error">{{ $t('settings.dangerZone') }}</h2>
      <div class="settings-group settings-group-danger" :data-working="deletingAll ? '' : undefined">
        <SettingsRow :title="$t('settings.deleteAllTitle')" :description="$t('settings.deleteAllBody')">
          <template #control>
            <ConfirmPopover
              :title="$t('settings.deleteAllConfirm')"
              :description="$t('settings.deleteAllConfirmBody')"
              :confirm-label="$t('settings.deleteAllConfirmBtn')"
              :disabled="deletingAll"
              @confirm="deleteAllData"
            >
              <UButton
                :label="$t('settings.deleteAllButton')"
                icon="i-lucide-trash-2"
                color="error"
                variant="subtle"
                :loading="deletingAll"
                :disabled="deletingAll"
              />
            </ConfirmPopover>
          </template>
          <p v-if="deletingAll" class="text-muted text-sm" role="status">
            {{ $t('settings.deleteAllProgress', { done: deletedCount, total: deleteTotal || '…' }) }}
          </p>
        </SettingsRow>
      </div>
    </section>

    <section class="settings-section" aria-labelledby="settings-about">
      <h2 id="settings-about" class="settings-heading">{{ $t('settings.about') }}</h2>
      <p class="text-muted text-sm">{{ $t('settings.aboutBody') }}</p>
      <div class="flex flex-wrap gap-2">
        <UButton
          to="/terms"
          :label="$t('settings.termsBtn')"
          icon="i-lucide-file-text"
          color="neutral"
          variant="subtle"
        />
        <UButton
          to="/privacy"
          :label="$t('settings.privacyBtn')"
          icon="i-lucide-shield"
          color="neutral"
          variant="subtle"
        />
      </div>
      <p class="text-muted text-sm">
        <a href="https://www.netlify.com" target="_blank" rel="noopener noreferrer" class="hover:text-accent">
          {{ $t('footer.hostedOn') }}
        </a>
      </p>
    </section>
  </div>
</template>
