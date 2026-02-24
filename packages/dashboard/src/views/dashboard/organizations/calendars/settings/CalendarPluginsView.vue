<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CalendarPluginsManager } from '@/components/calendars/settings';
import { useOrganizationStore } from '@/stores/organization.store';
import { useCalendarStore } from '@/stores/calendar.store';
import { useCalendarPermissions } from '@/composables/useCalendarPermissions';

const { t } = useI18n();
const organizationStore = useOrganizationStore();
const calendarStore = useCalendarStore();
const { currentOrganizationId } = storeToRefs(organizationStore);
const { currentCalendarId } = storeToRefs(calendarStore);
const { canManagePlugins } = useCalendarPermissions();

const organizationId = computed(() => currentOrganizationId.value ?? '');
const calendarId = computed(() => currentCalendarId.value ?? '');
</script>

<template>
  <Card v-if="organizationId && calendarId">
    <CardHeader>
      <CardTitle>{{ t('calendars.settings.pluginsManager.title') }}</CardTitle>
      <CardDescription>
        {{ t('calendars.settings.pluginsManager.description') }}
      </CardDescription>
    </CardHeader>
    <CardContent>
      <CalendarPluginsManager
        :organization-id="organizationId"
        :calendar-id="calendarId"
        :can-manage="canManagePlugins"
      />
    </CardContent>
  </Card>
</template>
