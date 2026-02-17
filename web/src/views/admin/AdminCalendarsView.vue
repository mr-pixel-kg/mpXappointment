<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import type { AdminCalendarResponseDto } from '@/types';

import { PageHeader } from '@/components/ui/page-header';
import { AdminCalendarsTable } from '@/components/admin/calendars';

const { t } = useI18n();
const router = useRouter();

function handleRowClick(calendar: AdminCalendarResponseDto, organizationId: string) {
  router.push({
    name: 'admin-calendar-detail',
    params: {
      organizationId,
      calendarId: calendar.id,
    },
  });
}
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('admin.calendars.title')"
      :description="t('admin.calendars.description')"
    />

    <AdminCalendarsTable @row-click="handleRowClick" />
  </div>
</template>
