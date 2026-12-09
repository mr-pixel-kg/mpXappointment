<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Users } from 'lucide-vue-next';
import type { UpcomingAppointment } from '@/types/stats.types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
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

const { t, locale } = useI18n();

function toDate(value: string): Date {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
}

function formatDay(value: string): string {
  const date = toDate(value);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const day = new Date(date);
  day.setHours(0, 0, 0, 0);
  const diff = Math.round((day.getTime() - today.getTime()) / 86400000);
  if (diff === 0 || diff === 1) {
    const label = new Intl.RelativeTimeFormat(locale.value, { numeric: 'auto' }).format(
      diff,
      'day',
    );
    return label.charAt(0).toLocaleUpperCase(locale.value) + label.slice(1);
  }
  return date.toLocaleDateString(locale.value, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

function formatClock(value: string): string {
  return new Date(value).toLocaleTimeString(locale.value, { hour: '2-digit', minute: '2-digit' });
}

function timeLabel(apt: UpcomingAppointment): string {
  if (!isAllDayAppointment(apt)) return formatClock(apt.start);
  const days = allDayAppointmentDayCount(apt.startDate!, apt.endDate!);
  return days > 1
    ? t('calendars.settings.appointments.details.dayCount', days)
    : t('calendars.settings.appointments.details.allDay');
}
</script>

<template>
  <Card class="flex flex-1 flex-col">
    <CardHeader>
      <CardTitle>{{ t('dashboard.appointments.upcoming') }}</CardTitle>
    </CardHeader>
    <CardContent class="flex flex-1 flex-col">
      <ul
        v-if="props.loading"
        class="divide-y"
      >
        <li
          v-for="i in 5"
          :key="i"
          class="flex items-center gap-4 py-3 first:pt-0 last:pb-0"
        >
          <Skeleton class="h-9 w-24" />
          <div class="flex-1 space-y-1.5">
            <Skeleton class="h-4 w-32" />
            <Skeleton class="h-3 w-24" />
          </div>
        </li>
      </ul>
      <ul
        v-else-if="props.appointments.length"
        class="divide-y"
      >
        <li
          v-for="apt in props.appointments"
          :key="apt.id"
          class="flex items-center gap-4 py-3 first:pt-0 last:pb-0"
        >
          <div class="w-24 shrink-0">
            <p class="text-sm font-medium tabular-nums">
              {{ timeLabel(apt) }}
            </p>
            <p class="text-muted-foreground text-xs">
              {{ formatDay(apt.startDate ?? apt.start) }}
            </p>
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-1.5">
              <p class="truncate text-sm font-medium">
                {{ apt.attendeeInfo?.firstName }} {{ apt.attendeeInfo?.lastName }}
              </p>
              <Users
                v-if="apt.groupId"
                class="text-muted-foreground size-3.5 shrink-0"
                :aria-label="t('calendars.settings.appointments.group.badge')"
              />
            </div>
            <p class="text-muted-foreground truncate text-xs">
              {{ apt.calendarName }}
            </p>
          </div>
          <p class="text-muted-foreground hidden max-w-[200px] truncate text-sm md:block">
            {{ apt.attendeeInfo?.email }}
          </p>
          <Badge
            v-if="apt.status !== 'confirmed'"
            variant="outline"
            class="shrink-0"
          >
            {{ t(`dashboard.status.${apt.status}`) }}
          </Badge>
        </li>
      </ul>
      <p
        v-else
        class="text-muted-foreground flex flex-1 items-center justify-center py-6 text-center text-sm"
      >
        {{ t('dashboard.appointments.noUpcoming') }}
      </p>
    </CardContent>
  </Card>
</template>
