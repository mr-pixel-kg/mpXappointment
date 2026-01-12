<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PasswordForm } from '@/components/settings';
import { useSettings } from '@/composables/useSettings';

const { t } = useI18n();
const { passwordLoading, handlePasswordChange } = useSettings();
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('settings.password.title') }}</CardTitle>
      <CardDescription>{{ t('settings.password.description') }}</CardDescription>
    </CardHeader>
    <CardContent>
      <PasswordForm :is-loading="passwordLoading" @submit="handlePasswordChange" />
    </CardContent>
  </Card>
</template>
