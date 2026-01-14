<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { AlertTriangle } from 'lucide-vue-next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  CalendarGeneralForm,
  CalendarDangerZone,
  CalendarAvatarForm,
} from '@/components/calendars/settings';
import { useCalendarSettings } from '@/composables/useCalendarSettings';
import { useCalendarStore } from '@/stores/calendar.store';

const { t } = useI18n();
const calendarStore = useCalendarStore();
const { isOwner, currentCalendar } = storeToRefs(calendarStore);
const {
  generalCurrentValues,
  updateLoading,
  deleteLoading,
  avatarLoading,
  handleGeneralUpdate,
  handleDeleteCalendar,
  handleLeaveCalendar,
  handleUploadAvatar,
  handleDeleteAvatar,
} = useCalendarSettings();

const calendarInitials = computed(() => {
  const name = currentCalendar.value?.name ?? '';
  return name
    .split(' ')
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
});
</script>

<template>
  <div class="space-y-6">
    <Card>
      <CardHeader>
        <CardTitle>{{ t('calendars.settings.avatar.title') }}</CardTitle>
        <CardDescription>
          {{ t('calendars.settings.avatar.description') }}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <CalendarAvatarForm
          :current-avatar="currentCalendar?.avatar"
          :calendar-initials="calendarInitials"
          :is-loading="avatarLoading"
          @upload="handleUploadAvatar"
          @delete="handleDeleteAvatar"
        />
      </CardContent>
    </Card>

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
