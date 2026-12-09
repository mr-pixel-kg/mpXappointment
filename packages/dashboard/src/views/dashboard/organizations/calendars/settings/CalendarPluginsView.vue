<script setup lang="ts">
import { Card, CardContent } from '@/components/ui/card';
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { CalendarPluginsManager } from '@/components/calendars/settings';
import { useOrganizationStore } from '@/stores/organization.store';
import { useCalendarStore } from '@/stores/calendar.store';
import { useCalendarPermissions } from '@/composables/useCalendarPermissions';

const organizationStore = useOrganizationStore();
const calendarStore = useCalendarStore();
const { currentOrganizationId } = storeToRefs(organizationStore);
const { currentCalendarId } = storeToRefs(calendarStore);
const { canManagePlugins } = useCalendarPermissions();

const organizationId = computed(() => currentOrganizationId.value ?? '');
const calendarId = computed(() => currentCalendarId.value ?? '');
</script>

<template>
  <Card>
    <CardContent>
      <CalendarPluginsManager
        v-if="organizationId && calendarId"
        :organization-id="organizationId"
        :calendar-id="calendarId"
        :can-manage="canManagePlugins"
      />
    </CardContent>
  </Card>
</template>
