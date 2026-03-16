<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ProfileForm } from '@/components/settings';
import { useSettings } from '@/composables/useSettings';

const { t } = useI18n();
const { profileCurrentValues, profileLoading, handleProfileUpdate } = useSettings();
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('settings.profile.title') }}</CardTitle>
      <CardDescription>
        {{ t('settings.profile.description') }}
      </CardDescription>
    </CardHeader>
    <CardContent>
      <ProfileForm
        :current-values="profileCurrentValues"
        :is-loading="profileLoading"
        @submit="handleProfileUpdate"
      />
    </CardContent>
  </Card>
</template>
