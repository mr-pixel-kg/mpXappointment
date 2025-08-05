<template>
  <Card>
    <CardHeader>
      <CardTitle class="flex items-center gap-2">
        <Activity class="h-5 w-5" />
        Plugin Activity Log
      </CardTitle>
      <div class="flex items-center justify-between">
        <p class="text-sm text-muted-foreground">
          Recent plugin operations and sync activities
        </p>
        <div class="flex items-center gap-2">
          <Select v-model="selectedFilter" @update:model-value="loadActivities">
            <SelectTrigger class="w-40">
              <SelectValue placeholder="Filter by type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Activities</SelectItem>
              <SelectItem value="create">Create Operations</SelectItem>
              <SelectItem value="update">Update Operations</SelectItem>
              <SelectItem value="delete">Delete Operations</SelectItem>
              <SelectItem value="fetch">Fetch Operations</SelectItem>
              <SelectItem value="failure">Errors Only</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="sm"
            :disabled="isLoading"
            @click="loadActivities"
          >
            <RefreshCw :class="['h-4 w-4', isLoading && 'animate-spin']" />
          </Button>
        </div>
      </div>
    </CardHeader>
    <CardContent>
      <div v-if="isLoading" class="space-y-3">
        <Skeleton v-for="i in 5" :key="i" class="h-16 w-full" />
      </div>

      <Alert v-else-if="error" variant="destructive">
        <AlertCircle class="h-4 w-4" />
        <AlertTitle>Failed to Load Activity Log</AlertTitle>
        <AlertDescription>
          {{ error }}
          <Button
            variant="outline"
            size="sm"
            class="ml-3"
            @click="loadActivities"
          >
            Try Again
          </Button>
        </AlertDescription>
      </Alert>

      <div v-else-if="activities.length > 0" class="space-y-4">
        <div
          v-for="activity in activities"
          :key="activity.id"
          class="flex items-start gap-3 p-4 rounded-lg border hover:bg-muted/50 transition-colors"
        >
          <div class="flex-shrink-0 mt-1">
            <div
              :class="[
                'p-2 rounded-full',
                getActivityColor(activity.operationType, activity.syncStatus),
              ]"
            >
              <component
                :is="getActivityIcon(activity.operationType)"
                class="h-4 w-4"
              />
            </div>
          </div>

          <div class="flex-1 min-w-0">
            <div class="flex items-start justify-between">
              <div class="flex-1">
                <p class="font-medium text-sm">
                  {{ getActivityDescription(activity) }}
                </p>
                <div
                  class="flex items-center gap-4 mt-1 text-xs text-muted-foreground"
                >
                  <span>{{ formatDate(activity.createdAt) }}</span>
                  <Badge
                    :variant="getStatusVariant(activity.syncStatus)"
                    class="text-xs"
                  >
                    {{ activity.syncStatus }}
                  </Badge>
                  <span v-if="activity.responseTimeMs"
                    >{{ activity.responseTimeMs }}ms</span
                  >
                  <span class="text-primary font-medium">{{
                    activity.pluginName
                  }}</span>
                </div>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger as-child>
                  <Button variant="ghost" size="sm">
                    <MoreHorizontal class="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem @click="viewActivityDetails(activity)">
                    <Eye class="h-4 w-4 mr-2" />
                    View Details
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div
              v-if="activity.errors && activity.errors.length > 0"
              class="mt-2 p-2 bg-red-50 dark:bg-red-950/20 rounded text-xs"
            >
              <p class="text-red-700 dark:text-red-300">
                {{ activity.errors.join("; ") }}
              </p>
            </div>

            <div
              v-if="activity.message"
              class="mt-2 text-xs text-muted-foreground"
            >
              {{ activity.message }}
            </div>

            <div
              v-if="activity.warnings && activity.warnings.length > 0"
              class="mt-2 p-2 bg-yellow-50 dark:bg-yellow-950/20 rounded text-xs"
            >
              <p class="text-yellow-700 dark:text-yellow-300">
                {{ activity.warnings.join("; ") }}
              </p>
            </div>
          </div>
        </div>

        <div v-if="hasMore" class="text-center pt-4">
          <Button
            variant="outline"
            :disabled="isLoadingMore"
            @click="loadMoreActivities"
          >
            {{ isLoadingMore ? "Loading..." : "Load More" }}
          </Button>
        </div>
      </div>

      <div v-else class="text-center py-8">
        <Activity class="h-12 w-12 mx-auto text-muted-foreground mb-4" />
        <h3 class="text-lg font-semibold mb-2">No activity found</h3>
        <p class="text-muted-foreground">
          {{
            selectedFilter === "all"
              ? "No plugin activities have been recorded yet."
              : `No ${selectedFilter} activities found.`
          }}
        </p>
      </div>
    </CardContent>
  </Card>

  <Dialog :open="showDetailsDialog" @update:open="showDetailsDialog = false">
    <DialogContent class="max-w-2xl">
      <DialogHeader>
        <DialogTitle>Activity Details</DialogTitle>
        <DialogDescription>
          Detailed information about this plugin activity
        </DialogDescription>
      </DialogHeader>

      <div v-if="selectedActivity" class="space-y-4">
        <div class="grid grid-cols-2 gap-4">
          <div>
            <Label class="text-sm font-medium">Plugin</Label>
            <p class="text-sm">{{ selectedActivity.pluginName }}</p>
          </div>
          <div>
            <Label class="text-sm font-medium">Operation</Label>
            <p class="text-sm capitalize">
              {{ selectedActivity.operationType }}
            </p>
          </div>
          <div>
            <Label class="text-sm font-medium">Status</Label>
            <Badge :variant="getStatusVariant(selectedActivity.syncStatus)">
              {{ selectedActivity.syncStatus }}
            </Badge>
          </div>
          <div>
            <Label class="text-sm font-medium">Timestamp</Label>
            <p class="text-sm">
              {{ formatFullDate(selectedActivity.createdAt) }}
            </p>
          </div>
          <div v-if="selectedActivity.responseTimeMs">
            <Label class="text-sm font-medium">Response Time</Label>
            <p class="text-sm">{{ selectedActivity.responseTimeMs }}ms</p>
          </div>
          <div v-if="selectedActivity.retryAttempt > 0">
            <Label class="text-sm font-medium">Retry Attempt</Label>
            <p class="text-sm">{{ selectedActivity.retryAttempt }}</p>
          </div>
        </div>

        <div v-if="selectedActivity.appointmentId">
          <Label class="text-sm font-medium">Appointment ID</Label>
          <p class="text-sm font-mono">{{ selectedActivity.appointmentId }}</p>
        </div>

        <div v-if="selectedActivity.externalId">
          <Label class="text-sm font-medium">External ID</Label>
          <p class="text-sm font-mono">{{ selectedActivity.externalId }}</p>
        </div>

        <div v-if="selectedActivity.message">
          <Label class="text-sm font-medium">Message</Label>
          <p class="text-sm">{{ selectedActivity.message }}</p>
        </div>

        <div
          v-if="selectedActivity.errors && selectedActivity.errors.length > 0"
        >
          <Label class="text-sm font-medium">Errors</Label>
          <div class="p-3 bg-red-50 dark:bg-red-950/20 rounded-lg">
            <ul class="text-xs text-red-700 dark:text-red-300 space-y-1">
              <li v-for="(err, index) in selectedActivity.errors" :key="index">
                • {{ err }}
              </li>
            </ul>
          </div>
        </div>

        <div
          v-if="
            selectedActivity.warnings && selectedActivity.warnings.length > 0
          "
        >
          <Label class="text-sm font-medium">Warnings</Label>
          <div class="p-3 bg-yellow-50 dark:bg-yellow-950/20 rounded-lg">
            <ul class="text-xs text-yellow-700 dark:text-yellow-300 space-y-1">
              <li
                v-for="(warning, index) in selectedActivity.warnings"
                :key="index"
              >
                • {{ warning }}
              </li>
            </ul>
          </div>
        </div>

        <div v-if="selectedActivity.metadata">
          <Label class="text-sm font-medium">Metadata</Label>
          <div class="p-3 bg-muted rounded-lg">
            <pre class="text-xs">{{
              JSON.stringify(selectedActivity.metadata, null, 2)
            }}</pre>
          </div>
        </div>
      </div>

      <DialogFooter>
        <Button variant="outline" @click="showDetailsDialog = false"
          >Close</Button
        >
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from "vue";
import { toast } from "vue-sonner";
import {
  Activity,
  RefreshCw,
  Settings,
  AlertCircle,
  Clock,
  MoreHorizontal,
  Eye,
  Plus,
  Trash2,
  Download,
} from "lucide-vue-next";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import PluginService from "@/services/plugin.service";
import type { PluginActivityLog } from "@/types/plugin.types";

interface Props {
  organizationId: string;
  pluginName?: string;
}

const props = defineProps<Props>();

const activities = ref<PluginActivityLog[]>([]);
const selectedActivity = ref<PluginActivityLog | null>(null);
const selectedFilter = ref("all");
const isLoading = ref(false);
const isLoadingMore = ref(false);
const error = ref<string | null>(null);
const hasMore = ref(true);
const currentOffset = ref(0);
const showDetailsDialog = ref(false);

const limit = 20;

onMounted(() => {
  loadActivities();
});

watch(
  () => props.organizationId,
  () => {
    if (props.organizationId) {
      loadActivities();
    }
  },
);

async function loadActivities() {
  try {
    isLoading.value = true;
    error.value = null;
    currentOffset.value = 0;

    const options: any = {
      limit,
      offset: 0,
    };

    if (props.pluginName) {
      options.pluginName = props.pluginName;
    }

    if (selectedFilter.value !== "all") {
      if (selectedFilter.value === "failure") {
        options.syncStatus = "failure";
      } else {
        options.operationType = selectedFilter.value;
      }
    }

    const result = await PluginService.getActivityLogs(
      props.organizationId,
      options,
    );

    activities.value = result.logs;
    hasMore.value = result.total > result.logs.length;
    currentOffset.value = result.logs.length;
  } catch (err: any) {
    error.value = err.message;
    toast.error("Failed to load activity log", {
      description: err.message,
    });
  } finally {
    isLoading.value = false;
  }
}

async function loadMoreActivities() {
  try {
    isLoadingMore.value = true;

    const options: any = {
      limit,
      offset: currentOffset.value,
    };

    if (props.pluginName) {
      options.pluginName = props.pluginName;
    }

    if (selectedFilter.value !== "all") {
      if (selectedFilter.value === "failure") {
        options.syncStatus = "failure";
      } else {
        options.operationType = selectedFilter.value;
      }
    }

    const result = await PluginService.getActivityLogs(
      props.organizationId,
      options,
    );

    activities.value.push(...result.logs);
    hasMore.value = activities.value.length < result.total;
    currentOffset.value = activities.value.length;
  } catch (err: any) {
    toast.error("Failed to load more activities", {
      description: err.message,
    });
  } finally {
    isLoadingMore.value = false;
  }
}

function viewActivityDetails(activity: PluginActivityLog) {
  selectedActivity.value = activity;
  showDetailsDialog.value = true;
}

function getActivityIcon(operationType: string) {
  switch (operationType) {
    case "create":
      return Plus;
    case "update":
      return Settings;
    case "delete":
      return Trash2;
    case "fetch":
      return Download;
    default:
      return Clock;
  }
}

function getActivityColor(operationType: string, syncStatus: string) {
  if (syncStatus === "failure") {
    return "bg-red-100 dark:bg-red-950/20 text-red-600 dark:text-red-400";
  }
  if (syncStatus === "success") {
    return "bg-green-100 dark:bg-green-950/20 text-green-600 dark:text-green-400";
  }
  if (syncStatus === "warning") {
    return "bg-yellow-100 dark:bg-yellow-950/20 text-yellow-600 dark:text-yellow-400";
  }
  if (syncStatus === "pending" || syncStatus === "retrying") {
    return "bg-blue-100 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400";
  }
  return "bg-gray-100 dark:bg-gray-950/20 text-gray-600 dark:text-gray-400";
}

function getStatusVariant(
  status: string,
): "default" | "secondary" | "destructive" {
  switch (status) {
    case "success":
      return "default";
    case "failure":
      return "destructive";
    case "warning":
      return "secondary";
    default:
      return "secondary";
  }
}

function getActivityDescription(activity: PluginActivityLog): string {
  const operation = activity.operationType;
  const plugin = activity.pluginName;

  switch (operation) {
    case "create":
      return `Created appointment via ${plugin} plugin`;
    case "update":
      return `Updated appointment via ${plugin} plugin`;
    case "delete":
      return `Deleted appointment via ${plugin} plugin`;
    case "fetch":
      return `Fetched appointments from ${plugin} plugin`;
    default:
      return `${operation} operation via ${plugin} plugin`;
  }
}

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 1) {
    return "Just now";
  } else if (diffMins < 60) {
    return `${diffMins} minute${diffMins > 1 ? "s" : ""} ago`;
  } else if (diffHours < 24) {
    return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
  } else if (diffDays < 7) {
    return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
  } else {
    return date.toLocaleDateString();
  }
}

function formatFullDate(dateString: string): string {
  return new Date(dateString).toLocaleString();
}
</script>
