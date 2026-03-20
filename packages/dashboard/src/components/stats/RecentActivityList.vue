<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { RecentActivityItem } from '@/types/stats.types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { getEventStyle, formatEventType, formatRelativeTime } from '@/lib/stats-utils';

interface Props {
  activities: RecentActivityItem[];
  loading?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
});

const { t } = useI18n();
</script>

<template>
  <Card>
    <CardHeader>
      <template v-if="props.loading">
        <Skeleton class="h-5 w-32" />
        <Skeleton class="h-4 w-48" />
      </template>
      <template v-else>
        <CardTitle>{{ t('dashboard.activity.recent') }}</CardTitle>
        <CardDescription>{{ t('dashboard.activity.recentDescription') }}</CardDescription>
      </template>
    </CardHeader>
    <CardContent class="p-0">
      <div class="divide-y">
        <template v-if="props.loading">
          <div
            v-for="i in 5"
            :key="i"
            class="flex items-center gap-4 px-6 py-4"
          >
            <Skeleton class="h-9 w-9 flex-shrink-0 rounded-lg" />
            <div class="min-w-0 flex-1">
              <Skeleton class="mb-0.5 h-5 w-36" />
              <Skeleton class="h-4 w-28" />
            </div>
            <Skeleton class="h-4 w-14 flex-shrink-0" />
          </div>
        </template>
        <template v-else>
          <div
            v-for="activityItem in props.activities"
            :key="activityItem.id"
            class="hover:bg-muted/50 flex items-center gap-4 px-6 py-4 transition-colors"
          >
            <div
              :class="[
                'flex size-9 flex-shrink-0 items-center justify-center rounded-lg text-sm font-semibold',
                getEventStyle(activityItem.eventType).classes,
              ]"
            >
              {{ getEventStyle(activityItem.eventType).icon }}
            </div>
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-medium">
                {{ activityItem.resourceName }}
              </p>
              <p class="text-muted-foreground text-xs">
                {{ formatEventType(activityItem.eventType) }}
              </p>
            </div>
            <span class="text-muted-foreground flex-shrink-0 text-xs">
              {{ formatRelativeTime(activityItem.createdAt) }}
            </span>
          </div>
          <div
            v-if="!props.activities?.length"
            class="text-muted-foreground px-6 py-12 text-center text-sm"
          >
            {{ t('dashboard.activity.noRecent') }}
          </div>
        </template>
      </div>
    </CardContent>
  </Card>
</template>
