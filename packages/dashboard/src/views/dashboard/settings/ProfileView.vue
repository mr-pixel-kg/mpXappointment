<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AvatarForm, DangerZone, ProfileForm } from '@/components/settings';
import { useSettings } from '@/composables/useSettings';

const { t } = useI18n();
const {
  user,
  userInitials,
  avatarLoading,
  profileCurrentValues,
  profileLoading,
  deleteLoading,
  handleAvatarUpload,
  handleAvatarDelete,
  handleProfileUpdate,
  handleAccountDelete,
} = useSettings();
</script>

<template>
  <div class="space-y-6">
    <Card>
      <CardHeader>
        <CardTitle>{{ t('settings.profile.title') }}</CardTitle>
      </CardHeader>
      <CardContent class="space-y-8">
        <AvatarForm
          :current-avatar="user?.avatar"
          :user-initials="userInitials"
          :is-loading="avatarLoading"
          @upload="handleAvatarUpload"
          @delete="handleAvatarDelete"
        />
        <ProfileForm
          :current-values="profileCurrentValues"
          :is-loading="profileLoading"
          @submit="handleProfileUpdate"
        />
      </CardContent>
    </Card>

    <DangerZone
      :is-loading="deleteLoading"
      @submit="handleAccountDelete"
    />
  </div>
</template>
