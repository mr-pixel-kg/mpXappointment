<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DangerZone } from '@/components/settings';
import { useSettings } from '@/composables/useSettings';

const { t } = useI18n();
const { deleteLoading, handleAccountDelete } = useSettings();
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle class="text-destructive">
        {{ t('settings.danger.title') }}
      </CardTitle>
      <CardDescription>{{ t('settings.danger.description') }}</CardDescription>
    </CardHeader>
    <CardContent>
      <DangerZone
        :is-loading="deleteLoading"
        @submit="handleAccountDelete"
      />
    </CardContent>
  </Card>
</template>
