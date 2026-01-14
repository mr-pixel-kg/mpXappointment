<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { AlertTriangle } from 'lucide-vue-next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CalendarGeneralForm, CalendarDangerZone } from '@/components/calendars/settings';
import { useCalendarSettings } from '@/composables/useCalendarSettings';
import { useCalendarStore } from '@/stores/calendar.store';

const { t } = useI18n();
const calendarStore = useCalendarStore();
const { isOwner } = storeToRefs(calendarStore);
const {
  generalCurrentValues,
  updateLoading,
  deleteLoading,
  handleGeneralUpdate,
  handleDeleteCalendar,
  handleLeaveCalendar,
} = useCalendarSettings();
</script>

<template>
  <div class="space-y-6">
    <Card>
      <CardHeader>
        <CardTitle>{{ t('calendars.settings.generalForm.title') }}</CardTitle>
        <CardDescription>
          {{ t('calendars.settings.generalForm.cardDescription') }}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <CalendarGeneralForm
          :current-values="generalCurrentValues"
          :is-owner="isOwner"
          :is-loading="updateLoading"
          @submit="handleGeneralUpdate"
        />
      </CardContent>
    </Card>

    <Card class="border-destructive/50">
      <CardHeader>
        <CardTitle class="text-destructive flex items-center gap-2">
          <AlertTriangle class="h-5 w-5" />
          {{ t('calendars.settings.dangerZone.title') }}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <CalendarDangerZone
          :is-owner="isOwner"
          :is-loading="deleteLoading"
          :calendar-name="generalCurrentValues.name"
          @delete="handleDeleteCalendar"
          @leave="handleLeaveCalendar"
        />
      </CardContent>
    </Card>
  </div>
</template>
