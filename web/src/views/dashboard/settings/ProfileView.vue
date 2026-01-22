<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ProfileForm, LanguageSelector } from '@/components/settings';
import { useSettings } from '@/composables/useSettings';

const { t } = useI18n();
const {
  user,
  profileCurrentValues,
  profileLoading,
  languageLoading,
  handleProfileUpdate,
  handleLanguageChange,
} = useSettings();
</script>

<template>
  <div class="flex flex-col gap-6">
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

    <Card>
      <CardHeader>
        <CardTitle>{{ t('settings.language.title') }}</CardTitle>
        <CardDescription>
          {{ t('settings.language.description') }}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <LanguageSelector
          :current-language="user?.language ?? 'en'"
          :is-loading="languageLoading"
          @change="handleLanguageChange"
        />
      </CardContent>
    </Card>
  </div>
</template>
