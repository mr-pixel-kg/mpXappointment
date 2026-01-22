<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AppointmentsCalendar } from '@/components/calendars/settings';

const { t } = useI18n();
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('calendars.settings.appointments.title') }}</CardTitle>
      <CardDescription>
        {{ t('calendars.settings.appointments.description') }}
      </CardDescription>
    </CardHeader>
    <CardContent>
      <AppointmentsCalendar />
    </CardContent>
  </Card>
</template>
