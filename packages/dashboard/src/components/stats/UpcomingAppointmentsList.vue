<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { CalendarOff } from 'lucide-vue-next';
import type { UpcomingAppointment } from '@/types/stats.types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { getStatusClasses, formatTime, formatDate } from '@/lib/stats-utils';
import {
  allDayAppointmentDayCount,
  isAllDayAppointment,
} from '@/composables/useCalendarAppointments';

interface Props {
  appointments: UpcomingAppointment[];
  loading?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
});

const { t } = useI18n();
</script>

<template>
  <Card class="flex min-h-[280px] flex-1 flex-col">
    <CardHeader>
      <template v-if="props.loading">
        <Skeleton class="h-5 w-40" />
        <Skeleton class="h-4 w-56" />
      </template>
      <template v-else>
        <CardTitle>{{ t('dashboard.appointments.upcoming') }}</CardTitle>
        <CardDescription>{{ t('dashboard.appointments.upcomingDescription') }}</CardDescription>
      </template>
    </CardHeader>
    <CardContent class="flex flex-1 flex-col p-0">
      <template v-if="props.loading">
        <div class="divide-y">
          <div
            v-for="i in 5"
            :key="i"
            class="flex items-center gap-4 px-6 py-4"
          >
            <div class="w-16 shrink-0 text-center">
              <Skeleton class="mx-auto mb-1 h-3 w-12" />
              <Skeleton class="mx-auto h-7 w-12" />
            </div>
            <div class="bg-border w-px self-stretch" />
            <div class="min-w-0 flex-1">
              <div class="mb-0.5 flex items-center gap-2">
                <Skeleton class="h-5 w-28" />
                <Skeleton class="h-5 w-16 rounded-full" />
              </div>
              <Skeleton class="h-5 w-24" />
            </div>
            <div class="hidden flex-shrink-0 md:block">
              <Skeleton class="h-5 w-32" />
            </div>
          </div>
        </div>
      </template>
      <template v-else>
        <div
          v-if="props.appointments?.length"
          class="divide-y"
        >
          <div
            v-for="apt in props.appointments"
            :key="apt.id"
            class="hover:bg-muted/50 flex items-center gap-4 px-6 py-4 transition-colors"
          >
            <div class="w-16 shrink-0 text-center">
              <p class="text-muted-foreground text-[10px] font-medium tracking-wide uppercase">
                {{ formatDate(apt.startDate ?? apt.start) }}
              </p>
              <p
                v-if="isAllDayAppointment(apt)"
                class="text-muted-foreground text-xs font-semibold"
              >
                {{
                  allDayAppointmentDayCount(apt.startDate!, apt.endDate!) > 1
                    ? t(
                      'calendars.settings.appointments.details.dayCount',
                      allDayAppointmentDayCount(apt.startDate!, apt.endDate!),
                    )
                    : t('calendars.settings.appointments.details.allDay')
                }}
              </p>
              <p
                v-else
                class="text-lg font-semibold tabular-nums"
              >
                {{ formatTime(apt.start) }}
              </p>
            </div>
            <div class="bg-border w-px self-stretch" />
            <div class="min-w-0 flex-1">
              <div class="mb-0.5 flex items-center gap-2">
                <p class="truncate font-medium">
                  {{ apt.attendeeInfo?.firstName }} {{ apt.attendeeInfo?.lastName }}
                </p>
                <Badge
                  variant="secondary"
                  :class="getStatusClasses(apt.status)"
                  class="text-[10px]"
                >
                  {{ t(`dashboard.status.${apt.status}`) }}
                </Badge>
              </div>
              <p class="text-muted-foreground truncate text-sm">
                {{ apt.calendarName }}
              </p>
            </div>
            <div class="hidden flex-shrink-0 text-right md:block">
              <p class="text-muted-foreground max-w-[180px] truncate text-sm">
                {{ apt.attendeeInfo?.email }}
              </p>
            </div>
          </div>
        </div>
        <div
          v-else
          class="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center"
        >
          <div class="bg-muted/50 mb-4 rounded-full p-4">
            <CalendarOff class="text-muted-foreground h-8 w-8" />
          </div>
          <p class="text-muted-foreground text-sm">
            {{ t('dashboard.appointments.noUpcoming') }}
          </p>
        </div>
      </template>
    </CardContent>
  </Card>
</template>
