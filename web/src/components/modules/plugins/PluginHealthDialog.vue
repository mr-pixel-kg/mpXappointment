<template>
  <Dialog :open="open" @update:open="$emit('close')">
    <DialogContent
      class="!max-w-5xl w-full max-h-[70vh] h-[70vh] overflow-hidden"
    >
      <DialogHeader>
        <DialogTitle class="flex items-center gap-2">
          <Activity class="h-5 w-5" />
          Plugin Health & Metrics
        </DialogTitle>
        <DialogDescription>
          Health status and performance metrics for
          {{ formatPluginName(pluginName) }}
        </DialogDescription>
      </DialogHeader>

      <div v-if="isLoading" class="relative h-[70vh] overflow-y-auto space-y-6">
        <Skeleton class="h-8 w-1/3" />
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Skeleton
            v-for="i in 4"
            :key="`card-${i}`"
            class="h-24 w-full rounded"
          />
        </div>

        <Skeleton class="h-5 w-1/4 mt-4" />
        <div class="space-y-2">
          <div
            v-for="i in 3"
            :key="`detail-${i}`"
            class="p-3 rounded-lg border flex justify-between items-center"
          >
            <div class="flex items-center gap-3 w-3/4">
              <Skeleton class="h-3 w-3 rounded-full" />
              <div class="w-full">
                <Skeleton class="h-4 w-1/2 mb-1" />
                <Skeleton class="h-3 w-3/4" />
              </div>
            </div>
            <Skeleton class="h-4 w-12" />
          </div>
        </div>

        <Skeleton class="h-6 w-1/3 mt-4" />
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Skeleton
            v-for="i in 4"
            :key="`metric-${i}`"
            class="h-24 w-full rounded"
          />
        </div>

        <Skeleton class="h-20 w-full mt-4 rounded" />

        <Skeleton class="h-5 w-1/4 mt-4" />
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Skeleton
            v-for="i in 4"
            :key="`op-${i}`"
            class="h-16 w-full rounded"
          />
        </div>

        <Skeleton class="h-20 w-full mt-4 rounded" />
      </div>
      <div v-else-if="healthData || metricsData" class="space-y-6">
        <div v-if="healthData">
          <h3 class="text-lg font-semibold mb-4">Health Status</h3>
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent class="p-4">
                <div class="flex items-center gap-2">
                  <Badge
                    :variant="
                      healthData.health.status === 'healthy'
                        ? 'default'
                        : healthData.health.status === 'degraded'
                          ? 'secondary'
                          : 'destructive'
                    "
                    class="capitalize"
                  >
                    {{ healthData.health.status }}
                  </Badge>
                </div>
                <p class="text-sm text-muted-foreground mt-1">Overall Status</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent class="p-4">
                <div
                  v-if="metricsData?.uptime !== undefined"
                  class="text-2xl font-bold"
                >
                  {{ metricsData.uptime }}%
                </div>
                <p class="text-sm text-muted-foreground">Uptime</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent class="p-4">
                <div class="text-2xl font-bold text-red-600">
                  {{ Math.round((healthData.health.errorRate || 0) * 100) }}%
                </div>
                <p class="text-sm text-muted-foreground">Error Rate</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent class="p-4">
                <div class="text-2xl font-bold">
                  {{ Math.round(healthData.health.responseTime || 0) }}ms
                </div>
                <p class="text-sm text-muted-foreground">Response Time</p>
              </CardContent>
            </Card>
          </div>

          <div
            v-if="
              healthData.health.details && healthData.health.details.length > 0
            "
            class="mt-6"
          >
            <h4 class="text-md font-semibold mb-3">Component Health Details</h4>
            <div class="space-y-2">
              <div
                v-for="detail in healthData.health.details"
                :key="detail.component"
                class="flex items-center justify-between p-3 rounded-lg border"
              >
                <div class="flex items-center gap-3">
                  <div
                    :class="[
                      'h-3 w-3 rounded-full',
                      detail.status === 'ok'
                        ? 'bg-green-500'
                        : detail.status === 'warning'
                          ? 'bg-yellow-500'
                          : 'bg-red-500',
                    ]"
                  ></div>
                  <div>
                    <div class="font-medium">{{ detail.component }}</div>
                    <div class="text-sm text-muted-foreground">
                      {{ detail.message }}
                    </div>
                  </div>
                </div>
                <div class="text-right text-sm">
                  <div
                    v-if="detail.status === 'ok' && detail.responseTime"
                    class="text-muted-foreground"
                  >
                    {{ Math.round(detail.responseTime) }}ms
                  </div>
                  <div
                    v-else-if="detail.status !== 'ok'"
                    class="text-red-600 text-xs"
                  >
                    {{ detail.message.substring(0, 50) }}...
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div v-if="metricsData">
          <h3 class="text-lg font-semibold mb-4">Performance Metrics</h3>
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent class="p-4">
                <div class="text-2xl font-bold">
                  {{ metricsData.totalSyncs }}
                </div>
                <p class="text-sm text-muted-foreground">Total Syncs</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent class="p-4">
                <div class="text-2xl font-bold text-green-600">
                  {{ metricsData.successfulSyncs }}
                </div>
                <p class="text-sm text-muted-foreground">Successful</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent class="p-4">
                <div class="text-2xl font-bold text-red-600">
                  {{ metricsData.failedSyncs }}
                </div>
                <p class="text-sm text-muted-foreground">Failed</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent class="p-4">
                <div class="text-2xl font-bold">
                  {{ metricsData.averageResponseTime }}ms
                </div>
                <p class="text-sm text-muted-foreground">Avg Response Time</p>
              </CardContent>
            </Card>
          </div>

          <div class="mt-4">
            <Card>
              <CardContent class="p-4">
                <div class="flex items-center justify-between mb-2">
                  <span class="text-sm font-medium">Success Rate</span>
                  <span class="text-sm text-muted-foreground"
                    >{{ successRate }}%</span
                  >
                </div>
                <div class="w-full bg-gray-200 rounded-full h-2">
                  <div
                    class="bg-green-600 h-2 rounded-full transition-all"
                    :style="{ width: `${successRate}%` }"
                  ></div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div class="mt-6">
            <h4 class="text-md font-semibold mb-3">Operations Breakdown</h4>
            <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div class="text-center p-3 bg-muted/30 rounded">
                <div class="text-lg font-semibold">
                  {{ metricsData.operationsCount.create }}
                </div>
                <div class="text-xs text-muted-foreground">Created</div>
              </div>
              <div class="text-center p-3 bg-muted/30 rounded">
                <div class="text-lg font-semibold">
                  {{ metricsData.operationsCount.update }}
                </div>
                <div class="text-xs text-muted-foreground">Updated</div>
              </div>
              <div class="text-center p-3 bg-muted/30 rounded">
                <div class="text-lg font-semibold">
                  {{ metricsData.operationsCount.delete }}
                </div>
                <div class="text-xs text-muted-foreground">Deleted</div>
              </div>
              <div class="text-center p-3 bg-muted/30 rounded">
                <div class="text-lg font-semibold">
                  {{ metricsData.operationsCount.fetch }}
                </div>
                <div class="text-xs text-muted-foreground">Fetched</div>
              </div>
            </div>
          </div>

          <div v-if="metricsData.lastSyncAt" class="mt-4">
            <Card class="p-6">
              <div class="flex items-center justify-between">
                <div>
                  <h4 class="font-medium">Last Synchronization</h4>
                  <p class="text-sm text-muted-foreground">
                    {{ formatDate(metricsData.lastSyncAt) }}
                  </p>
                </div>
                <Badge variant="outline">
                  {{ metricsData.uptime }}% uptime
                </Badge>
              </div>
            </Card>
          </div>
        </div>
      </div>

      <div v-else class="text-center py-8">
        <Activity class="h-12 w-12 mx-auto text-muted-foreground mb-4" />
        <h3 class="text-lg font-semibold mb-2">No data available</h3>
        <p class="text-muted-foreground">
          Unable to load health and metrics data for this plugin.
        </p>
      </div>

      <DialogFooter class="flex w-full items-center gap-2">
        <div class="flex gap-2">
          <template v-if="isLoading">
            <Skeleton class="h-10 w-32" />
            <Skeleton class="h-10 w-40" />
          </template>
          <template v-else>
            <Button
              :disabled="isLoading"
              variant="outline"
              @click="refreshData"
            >
              <RefreshCw class="h-4 w-4 mr-2" />
              Refresh
            </Button>
            <Button
              :disabled="isTestingConnection"
              variant="outline"
              @click="testConnection"
            >
              <TestTube class="h-4 w-4 mr-2" />
              {{ isTestingConnection ? "Testing..." : "Test Connection" }}
            </Button>
          </template>
        </div>

        <Button @click="$emit('close')"> Close </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import { useRoute } from "vue-router";
import { toast } from "vue-sonner";
import { Activity, RefreshCw, TestTube } from "lucide-vue-next";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import PluginService from "@/services/plugin.service";
import type {
  PluginHealth,
  PluginMetrics,
  TestPluginConnectionResponse,
} from "@/types/plugin.types";

interface Props {
  open: boolean;
  pluginName: string;
}

const props = defineProps<Props>();
defineEmits<{
  close: [];
}>();

const route = useRoute();
const orgId = computed(() => route.params.orgId as string);

const healthData = ref<PluginHealth | null>(null);
const metricsData = ref<PluginMetrics | null>(null);
const testResult = ref<TestPluginConnectionResponse | null>(null);
const isLoading = ref(false);
const isTestingConnection = ref(false);

const successRate = computed(() => {
  if (!metricsData.value || metricsData.value.totalSyncs === 0) return 0;
  return Math.round(
    (metricsData.value.successfulSyncs / metricsData.value.totalSyncs) * 100,
  );
});

onMounted(async () => {
  await loadData();
});

async function loadData() {
  try {
    isLoading.value = true;
    await Promise.all([loadHealthData(), loadMetricsData()]);
  } catch (error: any) {
    toast.error("Failed to load plugin data", {
      description: error.message,
    });
  } finally {
    isLoading.value = false;
  }
}

async function loadHealthData() {
  try {
    healthData.value = await PluginService.getPluginHealth(
      orgId.value,
      props.pluginName,
    );
  } catch (error) {
    console.warn("Failed to load health data:", error);
    healthData.value = null;
  }
}

async function loadMetricsData() {
  try {
    metricsData.value = await PluginService.getPluginMetrics(
      orgId.value,
      props.pluginName,
    );
  } catch (error) {
    console.warn("Failed to load metrics data:", error);
    metricsData.value = null;
  }
}

async function refreshData() {
  testResult.value = null;
  await loadData();
}
async function testConnection() {
  try {
    isTestingConnection.value = true;

    testResult.value = await PluginService.testPluginConnection(
      orgId.value,
      props.pluginName,
    );

    if (testResult.value?.success) {
      toast.success("Connection successful");
    } else {
      toast.error(testResult.value?.message || "Connection test failed");
    }
  } catch (error: any) {
    const msg =
      error?.message || "An unexpected error occurred during testing.";
    toast.error(msg);
    testResult.value = {
      success: false,
      message: msg,
      testedAt: new Date().toISOString(),
    };
  } finally {
    isTestingConnection.value = false;
  }
}
function formatPluginName(name: string): string {
  return name
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleString();
}
</script>
