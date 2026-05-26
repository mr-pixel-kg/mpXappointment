<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { AlertTriangle } from 'lucide-vue-next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  CalendarGeneralForm,
  CalendarPolicyForm,
  CalendarDangerZone,
  CalendarAvatarForm,
} from '@/components/calendars/settings';
import { useCalendarSettings } from '@/composables/useCalendarSettings';
import { useCalendarStore } from '@/stores/calendar.store';
import { useCalendarPermissions } from '@/composables/useCalendarPermissions';

const { t } = useI18n();
const calendarStore = useCalendarStore();
const { currentCalendar } = storeToRefs(calendarStore);
const { isOwner, isMember, canEditCalendar } = useCalendarPermissions();
const {
  generalCurrentValues,
  policyCurrentValues,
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
          :disabled="!canEditCalendar"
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
          :disabled="!canEditCalendar"
          @submit="handleGeneralUpdate"
        />
      </CardContent>
    </Card>

    <Card>
      <CardHeader>
        <CardTitle>{{ t('calendars.settings.schedulingPolicy.title') }}</CardTitle>
        <CardDescription>
          {{ t('calendars.settings.schedulingPolicy.description') }}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <CalendarPolicyForm
          :current-values="policyCurrentValues"
          :is-loading="updateLoading"
          :disabled="!canEditCalendar"
          @submit="handleGeneralUpdate"
        />
      </CardContent>
    </Card>

    <Card
      v-if="isOwner || isMember"
      class="border-destructive/50"
    >
      <CardHeader>
        <CardTitle class="text-destructive flex items-center gap-2">
          <AlertTriangle class="h-5 w-5" />
          {{ t('calendars.settings.dangerZone.title') }}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <CalendarDangerZone
          :is-owner="isOwner"
          :is-member="isMember"
          :is-loading="deleteLoading"
          :calendar-name="generalCurrentValues.name"
          @delete="handleDeleteCalendar"
          @leave="handleLeaveCalendar"
        />
      </CardContent>
    </Card>
  </div>
</template>
