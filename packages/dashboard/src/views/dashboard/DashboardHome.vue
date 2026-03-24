<script setup lang="ts">
import { computed, ref } from 'vue';
import { storeToRefs } from 'pinia';
import { useI18n } from 'vue-i18n';
import { CalendarCheck, Hourglass, UserPlus, CalendarX } from 'lucide-vue-next';
import { Card, CardContent } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  StatsCard,
  AppointmentsTrendChart,
  UpcomingAppointmentsList,
  CalendarBreakdownChart,
  BusiestDaysChart,
  QuotaUsageCard,
  RecentActivityList,
} from '@/components/stats';
import { ChangelogList } from '@/components/changelog';
import { useStats } from '@/composables/useStats';
import { useChangelog } from '@/composables/useChangelog';
import { useOrganizationStore } from '@/stores/organization.store';

const { t } = useI18n();
const organizationStore = useOrganizationStore();
const { currentOrganization } = storeToRefs(organizationStore);

const pageTitle = computed(() => currentOrganization.value?.name ?? t('dashboard.title'));

const activeTab = ref('changelog');

const {
  timeRange,
  status,
  clients,
  quotas,
  upcoming,
  activity,
  isLoading,
  hasData,
  error,
  refetchAll,
  currentAppointmentStats,
  appointmentChartData,
  calendarBreakdownData,
  calendarTotal,
  peakDaysData,
  maxPeakDayCount,
} = useStats();

const { entries: changelogEntries } = useChangelog();

const showLoading = computed(() => isLoading.value && !hasData.value);

const trendDescription = computed(() => {
  return t(`dashboard.charts.trendDescription.${timeRange.value}`);
});

const calendarBreakdownDescription = computed(() => {
  return t(`dashboard.charts.calendarBreakdownDescription.${timeRange.value}`);
});

const busiestDaysDescription = computed(() => {
  return t(`dashboard.charts.busiestDaysDescription.${timeRange.value}`);
});
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="pageTitle"
      :description="t('dashboard.description')"
    >
      <template #actions>
        <Tabs
          v-if="activeTab === 'statistics'"
          v-model="timeRange"
        >
          <TabsList>
            <TabsTrigger value="today">
              {{ t('dashboard.timeRange.today') }}
            </TabsTrigger>
            <TabsTrigger value="week">
              {{ t('dashboard.timeRange.week') }}
            </TabsTrigger>
            <TabsTrigger value="month">
              {{ t('dashboard.timeRange.month') }}
            </TabsTrigger>
            <TabsTrigger value="total">
              {{ t('dashboard.timeRange.total') }}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </template>
    </PageHeader>

    <Tabs
      v-model="activeTab"
      class="space-y-6"
    >
      <TabsList>
        <TabsTrigger value="changelog">
          {{ t('dashboard.tabs.changelog') }}
        </TabsTrigger>
        <TabsTrigger value="statistics">
          {{ t('dashboard.tabs.statistics') }}
        </TabsTrigger>
      </TabsList>

      <TabsContent value="changelog">
        <ChangelogList :entries="changelogEntries" />
      </TabsContent>

      <TabsContent value="statistics">
        <template v-if="error">
          <Card>
            <CardContent class="py-12 text-center">
              <p class="text-muted-foreground mb-4">
                {{ error }}
              </p>
              <Button @click="refetchAll">
                {{ t('common.actions.retry') }}
              </Button>
            </CardContent>
          </Card>
        </template>

        <template v-else>
          <section class="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatsCard
              :loading="showLoading"
              :title="t('dashboard.stats.appointments')"
              :value="currentAppointmentStats?.value ?? 0"
              :icon="CalendarCheck"
              :delta="currentAppointmentStats?.delta ?? 0"
              :delta-percent="currentAppointmentStats?.deltaPercent ?? 0"
              :delta-color="
                currentAppointmentStats && currentAppointmentStats.delta >= 0 ? 'emerald' : 'red'
              "
              :hide-delta="timeRange === 'total'"
            >
              <template #delta-label>
                {{ t('dashboard.stats.fromPrevious') }}
              </template>
            </StatsCard>

            <StatsCard
              :loading="showLoading"
              :title="t('dashboard.stats.pending')"
              :value="status?.pendingCount.value ?? 0"
              :icon="Hourglass"
              :delta="status?.pendingCount.delta ?? 0"
              :delta-percent="status?.pendingCount.delta ?? 0"
              delta-color="amber"
              :hide-delta="timeRange === 'total'"
            >
              <template #delta-label>
                {{ t('dashboard.stats.fromPrevious') }}
              </template>
            </StatsCard>

            <StatsCard
              :loading="showLoading"
              :title="t('dashboard.stats.newClients')"
              :value="clients?.newClients.value ?? 0"
              :icon="UserPlus"
              :delta="clients?.newClients.delta ?? 0"
              :delta-percent="clients?.newClients.deltaPercent ?? 0"
              delta-color="emerald"
              :hide-delta="timeRange === 'total'"
            >
              <template #delta-label>
                {{ t('dashboard.stats.fromPrevious') }}
              </template>
            </StatsCard>

            <StatsCard
              :loading="showLoading"
              :title="t('dashboard.stats.cancellationRate')"
              :value="status?.cancellationRate.value ?? 0"
              :icon="CalendarX"
              :delta="status?.cancellationRate.delta ?? 0"
              :delta-percent="status?.cancellationRate.delta ?? 0"
              :delta-color="status && status.cancellationRate.delta <= 0 ? 'emerald' : 'red'"
              :hide-delta="timeRange === 'total'"
              unit="%"
            >
              <template #delta-label>
                {{ t('dashboard.stats.fromPrevious') }}
              </template>
            </StatsCard>
          </section>

          <div class="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div class="flex flex-col gap-6 lg:col-span-8">
              <AppointmentsTrendChart
                :loading="showLoading"
                :data="appointmentChartData"
                :time-range="timeRange"
                :title="t('dashboard.charts.trend')"
                :description="trendDescription"
              />

              <UpcomingAppointmentsList
                :loading="showLoading"
                :appointments="upcoming?.appointments ?? []"
              />
            </div>

            <div class="space-y-6 lg:col-span-4">
              <CalendarBreakdownChart
                :loading="showLoading"
                :data="calendarBreakdownData"
                :total="calendarTotal"
                :title="t('dashboard.charts.calendarBreakdown')"
                :description="calendarBreakdownDescription"
              />

              <BusiestDaysChart
                :loading="showLoading"
                :data="peakDaysData"
                :max-count="maxPeakDayCount"
                :title="t('dashboard.charts.busiestDays')"
                :description="busiestDaysDescription"
              />

              <QuotaUsageCard
                :loading="showLoading"
                :quotas="quotas"
              />
            </div>
          </div>

          <RecentActivityList
            class="mt-6"
            :loading="showLoading"
            :activities="activity?.activity ?? []"
          />
        </template>
      </TabsContent>
    </Tabs>
  </div>
</template>
