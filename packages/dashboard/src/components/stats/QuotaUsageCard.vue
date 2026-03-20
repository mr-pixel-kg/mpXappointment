<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { CalendarDays, Users, FileText } from 'lucide-vue-next';
import type { QuotasStats } from '@/types/stats.types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
</script>

<template>
  <Card>
    <CardHeader>
      <template v-if="props.loading">
        <Skeleton class="h-5 w-24" />
        <Skeleton class="h-4 w-36" />
      </template>
      <template v-else>
        <CardTitle>{{ t('dashboard.usage.title') }}</CardTitle>
        <CardDescription>{{ t('dashboard.usage.description') }}</CardDescription>
      </template>
    </CardHeader>
    <CardContent>
      <div class="space-y-4">
        <template v-if="props.loading">
          <div
            v-for="i in 3"
            :key="i"
            class="space-y-2"
          >
            <div class="flex items-center justify-between text-sm">
              <div class="flex items-center gap-2">
                <Skeleton class="h-4 w-4" />
                <Skeleton class="h-5 w-16" />
              </div>
              <Skeleton class="h-5 w-14" />
            </div>
            <Skeleton class="h-2 w-full rounded-full" />
          </div>
        </template>
        <template v-else-if="props.quotas">
          <div class="space-y-2">
            <div class="flex items-center justify-between text-sm">
              <span class="text-muted-foreground flex items-center gap-2">
                <CalendarDays class="h-4 w-4" />
                {{ t('dashboard.usage.calendars') }}
              </span>
              <span class="font-medium tabular-nums">
                {{ props.quotas?.calendars.used ?? 0 }}
                <span
                  v-if="props.quotas?.calendars.limit !== null"
                  class="text-muted-foreground font-normal"
                >
                  / {{ props.quotas?.calendars.limit }}
                </span>
                <span
                  v-else
                  class="font-normal text-red-500"
                >
                  {{ t('dashboard.usage.noPlan') }}
                </span>
              </span>
            </div>
            <div class="bg-muted h-2 overflow-hidden rounded-full">
              <div
                :class="[
                  'h-full rounded-full transition-all duration-500',
                  props.quotas?.calendars.limit === null
                    ? 'bg-red-500'
                    : isQuotaWarning(props.quotas!.calendars.used, props.quotas!.calendars.limit)
                      ? 'bg-amber-500'
                      : 'bg-primary',
                ]"
                :style="{
                  width:
                    props.quotas?.calendars.limit === null
                      ? '100%'
                      : `${Math.min(getQuotaPercent(props.quotas!.calendars.used, props.quotas!.calendars.limit) || 0, 100)}%`,
                }"
              />
            </div>
          </div>

          <div class="space-y-2">
            <div class="flex items-center justify-between text-sm">
              <span class="text-muted-foreground flex items-center gap-2">
                <FileText class="h-4 w-4" />
                {{ t('dashboard.usage.forms') }}
              </span>
              <span class="font-medium tabular-nums">
                {{ props.quotas?.forms.used ?? 0 }}
                <span
                  v-if="props.quotas?.forms.limit !== null"
                  class="text-muted-foreground font-normal"
                >
                  / {{ props.quotas?.forms.limit }}
                </span>
                <span
                  v-else
                  class="font-normal text-red-500"
                >
                  {{ t('dashboard.usage.noPlan') }}
                </span>
              </span>
            </div>
            <div class="bg-muted h-2 overflow-hidden rounded-full">
              <div
                :class="[
                  'h-full rounded-full transition-all duration-500',
                  props.quotas?.forms.limit === null
                    ? 'bg-red-500'
                    : isQuotaWarning(props.quotas!.forms.used, props.quotas!.forms.limit)
                      ? 'bg-amber-500'
                      : 'bg-primary',
                ]"
                :style="{
                  width:
                    props.quotas?.forms.limit === null
                      ? '100%'
                      : `${Math.min(getQuotaPercent(props.quotas!.forms.used, props.quotas!.forms.limit) || 0, 100)}%`,
                }"
              />
            </div>
          </div>

          <div class="space-y-2">
            <div class="flex items-center justify-between text-sm">
              <span class="text-muted-foreground flex items-center gap-2">
                <Users class="h-4 w-4" />
                {{ t('dashboard.usage.members') }}
              </span>
              <span class="font-medium tabular-nums">
                {{ props.quotas?.members.used ?? 0 }}
                <span
                  v-if="props.quotas?.members.limit !== null"
                  class="text-muted-foreground font-normal"
                >
                  / {{ props.quotas?.members.limit }}
                </span>
                <span
                  v-else
                  class="font-normal text-red-500"
                >
                  {{ t('dashboard.usage.noPlan') }}
                </span>
              </span>
            </div>
            <div class="bg-muted h-2 overflow-hidden rounded-full">
              <div
                :class="[
                  'h-full rounded-full transition-all duration-500',
                  props.quotas?.members.limit === null
                    ? 'bg-red-500'
                    : isQuotaWarning(props.quotas!.members.used, props.quotas!.members.limit)
                      ? 'bg-amber-500'
                      : 'bg-primary',
                ]"
                :style="{
                  width:
                    props.quotas?.members.limit === null
                      ? '100%'
                      : `${Math.min(getQuotaPercent(props.quotas!.members.used, props.quotas!.members.limit) || 0, 100)}%`,
                }"
              />
            </div>
          </div>
        </template>
      </div>
    </CardContent>
  </Card>
</template>
