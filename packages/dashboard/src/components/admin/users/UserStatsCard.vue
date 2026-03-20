<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Building2, Calendar, CalendarDays, Monitor } from 'lucide-vue-next';
import type { AdminUserDetailResponseDto } from '@/types';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

defineProps<{
  stats: AdminUserDetailResponseDto['stats'];
  sessionsCount: number;
}>();

const { t } = useI18n();
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('admin.users.stats.title') }}</CardTitle>
      <CardDescription>{{ t('admin.users.stats.description') }}</CardDescription>
    </CardHeader>
    <CardContent>
      <div class="grid grid-cols-2 gap-4">
        <div class="rounded-lg border p-4">
          <div class="flex items-center gap-2">
            <Building2 class="text-muted-foreground h-4 w-4" />
            <span class="text-muted-foreground text-sm">{{
              t('admin.users.stats.organizations')
            }}</span>
          </div>
          <p class="mt-2 text-2xl font-bold">
            {{ stats.totalOrganizations }}
          </p>
          <p class="text-muted-foreground text-xs">
            {{ t('admin.users.stats.owned', { count: stats.ownedOrganizations }) }}
          </p>
        </div>

        <div class="rounded-lg border p-4">
          <div class="flex items-center gap-2">
            <Calendar class="text-muted-foreground h-4 w-4" />
            <span class="text-muted-foreground text-sm">{{
              t('admin.users.stats.calendars')
            }}</span>
          </div>
          <p class="mt-2 text-2xl font-bold">
            {{ stats.totalCalendars }}
          </p>
        </div>

        <div class="rounded-lg border p-4">
          <div class="flex items-center gap-2">
            <CalendarDays class="text-muted-foreground h-4 w-4" />
            <span class="text-muted-foreground text-sm">{{
              t('admin.users.stats.appointments')
            }}</span>
          </div>
          <p class="mt-2 text-2xl font-bold">
            {{ stats.totalAppointments }}
          </p>
        </div>

        <div class="rounded-lg border p-4">
          <div class="flex items-center gap-2">
            <Monitor class="text-muted-foreground h-4 w-4" />
            <span class="text-muted-foreground text-sm">{{
              t('admin.users.stats.activeSessions')
            }}</span>
          </div>
          <p class="mt-2 text-2xl font-bold">
            {{ sessionsCount }}
          </p>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
