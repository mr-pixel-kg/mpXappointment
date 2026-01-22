<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AvailabilitySettings } from '@/components/calendars/settings';
import { useCalendarPermissions } from '@/composables/useCalendarPermissions';

const { t } = useI18n();
const { canEditCalendar } = useCalendarPermissions();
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
      <AvailabilitySettings :disabled="!canEditCalendar" />
    </CardContent>
  </Card>
</template>
