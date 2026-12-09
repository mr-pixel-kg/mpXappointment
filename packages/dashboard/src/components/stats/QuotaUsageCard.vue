<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { QuotasStats } from '@/types/stats.types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { getQuotaPercent, isQuotaWarning } from '@/lib/stats-utils';

interface Props {
  quotas: QuotasStats | null;
  loading?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
});

const { t } = useI18n();

const rows = computed(() => {
  if (!props.quotas) return [];
  return (['calendars', 'forms', 'members'] as const).map((key) => {
    const { used, limit } = props.quotas![key];
    return {
      key,
      label: t(`dashboard.usage.${key}`),
      used,
      limit,
      percent: Math.min(getQuotaPercent(used, limit) ?? 0, 100),
      warning: isQuotaWarning(used, limit),
    };
  });
});
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t('dashboard.usage.title') }}</CardTitle>
    </CardHeader>
    <CardContent class="space-y-4">
      <template v-if="props.loading">
        <div
          v-for="i in 3"
          :key="i"
          class="space-y-2"
        >
          <div class="flex items-center justify-between">
            <Skeleton class="h-4 w-20" />
            <Skeleton class="h-4 w-10" />
          </div>
          <Skeleton class="h-1.5 w-full rounded-full" />
        </div>
      </template>
      <div
        v-for="row in rows"
        v-else
        :key="row.key"
        class="space-y-2"
      >
        <div class="flex items-center justify-between text-sm">
          <span>{{ row.label }}</span>
          <span
            v-if="row.limit !== null"
            class="tabular-nums"
          >
            {{ row.used }}
            <span class="text-muted-foreground">/ {{ row.limit }}</span>
          </span>
          <span
            v-else
            class="text-muted-foreground"
          >
            {{ t('dashboard.usage.noPlan') }}
          </span>
        </div>
        <div
          v-if="row.limit !== null"
          class="bg-muted h-1.5 overflow-hidden rounded-full"
        >
          <div
            class="h-full rounded-full transition-all duration-500"
            :class="row.warning ? 'bg-amber-500' : 'bg-primary'"
            :style="{ width: `${row.percent}%` }"
          />
        </div>
      </div>
    </CardContent>
  </Card>
</template>
