<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AvatarForm } from '@/components/settings';
import { useSettings } from '@/composables/useSettings';

const { t } = useI18n();
const { user, userInitials, avatarLoading, handleAvatarUpload, handleAvatarDelete } = useSettings();
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('settings.avatar.title') }}</CardTitle>
      <CardDescription>{{ t('settings.avatar.description') }}</CardDescription>
    </CardHeader>
    <CardContent>
      <AvatarForm
        :current-avatar="user?.avatar"
        :user-initials="userInitials"
        :is-loading="avatarLoading"
        @upload="handleAvatarUpload"
        @delete="handleAvatarDelete"
      />
    </CardContent>
  </Card>
</template>
