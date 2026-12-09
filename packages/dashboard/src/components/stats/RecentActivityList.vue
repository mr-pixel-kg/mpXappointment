<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { RecentActivityItem } from '@/types/stats.types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatRelativeTime } from '@/utils/formatRelativeTime';

interface Props {
  activities: RecentActivityItem[];
  loading?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
});

const { t, te } = useI18n();

function describe(item: RecentActivityItem): string {
  const key = `dashboard.activity.events.${item.eventType}`;
  if (te(key)) return t(key, { name: item.resourceName ?? '' });
  return item.resourceName || t('dashboard.activity.other');
}
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('dashboard.activity.recent') }}</CardTitle>
    </CardHeader>
    <CardContent>
      <ul
        v-if="props.loading"
        class="divide-y"
      >
        <li
          v-for="i in 5"
          :key="i"
          class="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
        >
          <Skeleton class="h-4 w-56" />
          <Skeleton class="h-4 w-16" />
        </li>
      </ul>
      <ul
        v-else-if="props.activities.length"
        class="divide-y"
      >
        <li
          v-for="activityItem in props.activities"
          :key="activityItem.id"
          class="flex items-center justify-between gap-4 py-3 text-sm first:pt-0 last:pb-0"
        >
          <span class="min-w-0 truncate">{{ describe(activityItem) }}</span>
          <span class="text-muted-foreground shrink-0 text-xs">
            {{ formatRelativeTime(activityItem.createdAt) }}
          </span>
        </li>
      </ul>
      <p
        v-else
        class="text-muted-foreground py-6 text-center text-sm"
      >
        {{ t('dashboard.activity.noRecent') }}
      </p>
    </CardContent>
  </Card>
</template>
