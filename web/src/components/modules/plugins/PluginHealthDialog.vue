<template>
  <Dialog :open="open" @update:open="$emit('close')">
    <DialogContent class="!max-w-3xl">
      <DialogHeader>
        <DialogTitle class="flex items-center gap-3">
          <div
            v-if="plugin.logoUrl"
            class="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-1"
          >
            <img
              :src="apiBaseUrl + plugin.logoUrl"
              :alt="plugin.name + ' logo'"
              class="w-full h-full object-contain"
            />
          </div>
          <Activity v-else class="h-5 w-5 flex-shrink-0" />
          Plugin Health Check
        </DialogTitle>
        <DialogDescription>
          Verify the health and connectivity of {{ plugin.name }}
        </DialogDescription>
      </DialogHeader>
      <div v-if="isLoading" class="space-y-4 py-4">
        <div class="flex items-center justify-center py-8">
          <div class="text-center space-y-3">
            <Loader2 class="h-12 w-12 animate-spin text-primary mx-auto" />
            <p class="text-sm text-muted-foreground">Running health check...</p>
          </div>
        </div>
        <Skeleton class="h-20" />
      </div>
      <div v-else-if="error" class="space-y-4">
        <Card
          class="border-red-200 dark:border-red-900 bg-red-50/50 dark:bg-red-950/20"
        >
          <CardContent class="pt-6">
            <div class="flex items-start gap-4">
              <div
                class="p-3 rounded-full bg-red-100 dark:bg-red-900/40 shrink-0"
              >
                <AlertCircle class="h-6 w-6 text-red-600 dark:text-red-400" />
              </div>
              <div class="flex-1 space-y-2 min-w-0">
                <h3 class="font-semibold text-red-900 dark:text-red-100">
                  Health Check Failed
                </h3>
                <p class="text-sm text-red-800 dark:text-red-200">
                  {{ error }}
                </p>
                <div class="pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    class="border-red-200 dark:border-red-800"
                    @click="loadHealthStatus"
                  >
                    <RefreshCw class="h-3 w-3 mr-2" />
                    Retry
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Alert>
          <Info class="h-4 w-4" />
          <AlertTitle>Troubleshooting Tips</AlertTitle>
          <AlertDescription>
            <ul class="list-disc list-inside space-y-1 mt-2 text-sm">
              <li>Verify that the plugin configuration is correct</li>
              <li>Check network connectivity to external services</li>
              <li>Ensure credentials are valid and not expired</li>
              <li>Review the plugin logs for detailed error messages</li>
            </ul>
          </AlertDescription>
        </Alert>
      </div>

      <div v-else-if="healthStatus" class="space-y-3">
        <Card
          :class="[
            'border transition-colors',
            healthStatus.healthy
              ? 'border-green-200 dark:border-green-900 bg-green-50/50 dark:bg-green-950/20'
              : 'border-red-200 dark:border-red-900 bg-red-50/50 dark:bg-red-950/20',
          ]"
        >
          <CardContent class="py-4">
            <div class="flex items-start gap-3">
              <div
                :class="[
                  'p-2 rounded-full shrink-0',
                  healthStatus.healthy
                    ? 'bg-green-100 dark:bg-green-900/40'
                    : 'bg-red-100 dark:bg-red-900/40',
                ]"
              >
                <CheckCircle2
                  v-if="healthStatus.healthy"
                  class="h-6 w-6 text-green-600 dark:text-green-400"
                />
                <XCircle
                  v-else
                  class="h-6 w-6 text-red-600 dark:text-red-400"
                />
              </div>
              <div class="flex-1 space-y-1.5 min-w-0">
                <h3
                  :class="[
                    'text-lg font-semibold',
                    healthStatus.healthy
                      ? 'text-green-900 dark:text-green-100'
                      : 'text-red-900 dark:text-red-100',
                  ]"
                >
                  {{ healthStatus.healthy ? "Healthy" : "Unhealthy" }}
                </h3>
                <p
                  v-if="healthStatus.message"
                  :class="[
                    'text-sm leading-relaxed break-words',
                    healthStatus.healthy
                      ? 'text-green-800 dark:text-green-200'
                      : 'text-red-800 dark:text-red-200',
                  ]"
                >
                  {{ healthStatus.message }}
                </p>
                <div
                  class="flex items-center gap-1.5 text-xs text-muted-foreground pt-0.5"
                >
                  <Clock class="h-3 w-3 flex-shrink-0" />
                  <span>{{ formatTimestamp(checkedAt) }}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Alert variant="default">
          <Info class="h-4 w-4 flex-shrink-0" />
          <AlertTitle>About Health Checks</AlertTitle>
          <AlertDescription>
            Health checks verify that the plugin can successfully communicate
            with external services and perform its configured operations. This
            includes testing authentication, network connectivity, and basic
            functionality.
          </AlertDescription>
        </Alert>
        <div class="border rounded-md">
          <button
            class="w-full px-3 py-2 flex items-center justify-between hover:bg-muted/50 transition-colors rounded-md"
            @click="showTechnicalDetails = !showTechnicalDetails"
          >
            <div class="flex items-center gap-2">
              <Code class="h-4 w-4 flex-shrink-0" />
              <span class="text-sm font-medium">Technical Details</span>
            </div>
            <ChevronDown
              :class="[
                'h-4 w-4 transition-transform flex-shrink-0',
                showTechnicalDetails && 'rotate-180',
              ]"
            />
          </button>
          <div
            v-if="showTechnicalDetails"
            class="px-3 py-3 border-t bg-muted/20"
          >
            <dl class="space-y-3 text-sm">
              <div class="flex justify-between gap-4">
                <dt class="text-muted-foreground shrink-0">Status:</dt>
                <dd class="font-mono text-xs">
                  {{ healthStatus.healthy ? "healthy" : "unhealthy" }}
                </dd>
              </div>
              <div class="flex flex-col gap-2">
                <dt class="text-muted-foreground">Message:</dt>
                <dd class="font-mono text-xs break-words bg-muted p-2 rounded">
                  {{ healthStatus.message || "N/A" }}
                </dd>
              </div>
              <div class="flex justify-between gap-4">
                <dt class="text-muted-foreground shrink-0">Timestamp:</dt>
                <dd class="font-mono text-xs break-all">
                  {{ new Date(checkedAt).toISOString() }}
                </dd>
              </div>
              <div class="flex flex-col gap-2">
                <dt class="text-muted-foreground">Plugin ID:</dt>
                <dd class="font-mono text-xs break-all">{{ plugin.id }}</dd>
              </div>
              <div class="flex justify-between gap-4">
                <dt class="text-muted-foreground shrink-0">Plugin Name:</dt>
                <dd class="font-mono text-xs truncate">{{ plugin.name }}</dd>
              </div>
              <div v-if="calendarId" class="flex justify-between gap-4">
                <dt class="text-muted-foreground shrink-0">Scope:</dt>
                <dd class="font-mono text-xs">calendar</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      <DialogFooter class="gap-2">
        <Button variant="outline" @click="$emit('close')">Close</Button>
        <Button
          :disabled="isLoading"
          :variant="healthStatus?.healthy ? 'outline' : 'default'"
          @click="loadHealthStatus"
        >
          <RefreshCw :class="['h-4 w-4 mr-2', isLoading && 'animate-spin']" />
          {{ isLoading ? "Checking..." : "Run Health Check" }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";
import {
  Info,
  AlertCircle,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Activity,
  Loader2,
  Clock,
  Code,
  ChevronDown,
} from "lucide-vue-next";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import PluginService from "@/services/plugin.service";
import type { PluginHealthDto, PluginDto } from "@/services/plugin.service";
import { getApiBaseUrl } from "@/services/client";

interface Props {
  open: boolean;
  plugin: PluginDto;
  orgId: string;
  calendarId?: string;
}

const props = defineProps<Props>();
defineEmits<{
  close: [];
}>();

const apiBaseUrl = getApiBaseUrl();
const healthStatus = ref<PluginHealthDto | null>(null);
const isLoading = ref(false);
const error = ref<string | null>(null);
const checkedAt = ref<Date>(new Date());
const showTechnicalDetails = ref(false);

onMounted(() => {
  loadHealthStatus();
});

async function loadHealthStatus() {
  try {
    isLoading.value = true;
    error.value = null;

    if (props.calendarId) {
      healthStatus.value = await PluginService.checkHealthForCalendar(
        props.orgId,
        props.calendarId,
        props.plugin.id,
      );
    } else {
      healthStatus.value = await PluginService.checkHealthForOrganization(
        props.orgId,
        props.plugin.id,
      );
    }

    checkedAt.value = new Date();
  } catch (err: any) {
    error.value = err.message || "Failed to check plugin health";
    checkedAt.value = new Date();
  } finally {
    isLoading.value = false;
  }
}

function formatTimestamp(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);

  if (diffSec < 10) return "just now";
  if (diffSec < 60) return `${diffSec} seconds ago`;
  if (diffMin === 1) return "1 minute ago";
  if (diffMin < 60) return `${diffMin} minutes ago`;

  return date.toLocaleString();
}
</script>
