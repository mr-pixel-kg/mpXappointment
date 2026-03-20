<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PasswordForm, TwoFactorSettings } from '@/components/settings';
import { useSettings } from '@/composables/useSettings';

const { t } = useI18n();
const { passwordLoading, handlePasswordChange } = useSettings();
</script>

<template>
  <div class="space-y-6">
    <Card>
      <CardHeader>
        <CardTitle>{{ t('settings.password.title') }}</CardTitle>
        <CardDescription>{{ t('settings.password.description') }}</CardDescription>
      </CardHeader>
      <CardContent>
        <PasswordForm
          :is-loading="passwordLoading"
          @submit="handlePasswordChange"
        />
      </CardContent>
    </Card>

    <Card>
      <CardHeader>
        <CardTitle>{{ t('settings.twoFactor.title') }}</CardTitle>
        <CardDescription>{{ t('settings.twoFactor.description') }}</CardDescription>
      </CardHeader>
      <CardContent>
        <TwoFactorSettings />
      </CardContent>
    </Card>
  </div>
</template>
