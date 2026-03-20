<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Users, Calendar, FileText, CalendarDays } from 'lucide-vue-next';
import type { OrganizationStatsResponseDto, QuotaResponseDto } from '@/types';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

defineProps<{
  stats: OrganizationStatsResponseDto | null;
  quota: QuotaResponseDto | null;
}>();

const { t } = useI18n();
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('admin.organizations.stats.title') }}</CardTitle>
      <CardDescription>{{ t('admin.organizations.stats.description') }}</CardDescription>
    </CardHeader>
    <CardContent>
      <div class="grid grid-cols-2 gap-4">
        <div class="rounded-lg border p-4">
          <div class="flex items-center gap-2">
            <Users class="text-muted-foreground h-4 w-4" />
            <span class="text-muted-foreground text-sm">{{
              t('admin.organizations.stats.members')
            }}</span>
          </div>
          <p class="mt-2 text-2xl font-bold">
            {{ stats?.memberCount ?? '-' }}
          </p>
          <p class="text-muted-foreground text-xs">
            <template v-if="quota">
              {{
                t('admin.organizations.quota.max', { count: quota.maxUsers })
              }}
            </template>
            <template v-else>
              {{ t('admin.organizations.quota.noLimit') }}
            </template>
          </p>
        </div>

        <div class="rounded-lg border p-4">
          <div class="flex items-center gap-2">
            <Calendar class="text-muted-foreground h-4 w-4" />
            <span class="text-muted-foreground text-sm">{{
              t('admin.organizations.stats.calendars')
            }}</span>
          </div>
          <p class="mt-2 text-2xl font-bold">
            {{ stats?.calendarCount ?? '-' }}
          </p>
          <p class="text-muted-foreground text-xs">
            <template v-if="quota">
              {{
                t('admin.organizations.quota.max', { count: quota.maxCalendars })
              }}
            </template>
            <template v-else>
              {{ t('admin.organizations.quota.noLimit') }}
            </template>
          </p>
        </div>

        <div class="rounded-lg border p-4">
          <div class="flex items-center gap-2">
            <FileText class="text-muted-foreground h-4 w-4" />
            <span class="text-muted-foreground text-sm">{{
              t('admin.organizations.stats.forms')
            }}</span>
          </div>
          <p class="mt-2 text-2xl font-bold">
            {{ stats?.formCount ?? '-' }}
          </p>
        </div>

        <div class="rounded-lg border p-4">
          <div class="flex items-center gap-2">
            <CalendarDays class="text-muted-foreground h-4 w-4" />
            <span class="text-muted-foreground text-sm">{{
              t('admin.organizations.stats.appointments')
            }}</span>
          </div>
          <p class="mt-2 text-2xl font-bold">
            {{ stats?.appointmentCount ?? '-' }}
          </p>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
