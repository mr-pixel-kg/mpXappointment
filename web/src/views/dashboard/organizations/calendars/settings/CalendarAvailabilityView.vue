<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AvailabilitySettings } from '@/components/calendars/settings';

const { t } = useI18n();
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('calendars.settings.availability.title') }}</CardTitle>
      <CardDescription>
        {{ t('calendars.settings.availability.description') }}
      </CardDescription>
    </CardHeader>
    <CardContent>
      <AvailabilitySettings />
    </CardContent>
  </Card>
</template>
