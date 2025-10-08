<template>
  <Dialog :open="open" @update:open="$emit('close')">
    <DialogContent class="max-w-2xl">
      <DialogHeader>
        <DialogTitle>Plugin Health Check</DialogTitle>
        <DialogDescription>
          Check the health status of this plugin integration
        </DialogDescription>
      </DialogHeader>

      <div v-if="isLoading" class="space-y-4">
        <Skeleton class="h-24 w-full" />
        <Skeleton class="h-16 w-full" />
      </div>

      <div v-else-if="error" class="space-y-4">
        <Alert variant="destructive">
          <AlertCircle class="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{{ error }}</AlertDescription>
        </Alert>
      </div>

      <div v-else-if="healthStatus" class="space-y-4">
        <Card>
          <CardContent class="pt-6">
            <div class="flex items-center gap-4">
              <div
                :class="[
                  'p-4 rounded-full',
                  healthStatus.healthy
                    ? 'bg-green-100 dark:bg-green-900/20'
                    : 'bg-red-100 dark:bg-red-900/20',
                ]"
              >
                <CheckCircle2
                  v-if="healthStatus.healthy"
                  class="h-8 w-8 text-green-600 dark:text-green-400"
                />
                <XCircle
                  v-else
                  class="h-8 w-8 text-red-600 dark:text-red-400"
                />
              </div>
              <div class="flex-1">
                <h3 class="text-lg font-semibold">
                  {{ healthStatus.healthy ? "Healthy" : "Unhealthy" }}
                </h3>
                <p
                  v-if="healthStatus.message"
                  class="text-sm text-muted-foreground"
                >
                  {{ healthStatus.message }}
                </p>
              </div>
              <Badge
                :variant="healthStatus.healthy ? 'default' : 'destructive'"
              >
                {{ healthStatus.healthy ? "Active" : "Issues Detected" }}
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Alert>
          <Info class="h-4 w-4" />
          <AlertTitle>About Health Checks</AlertTitle>
          <AlertDescription>
            Health checks verify that the plugin can successfully communicate
            with external services and perform its configured operations.
          </AlertDescription>
        </Alert>

        <div v-if="!healthStatus.healthy" class="flex justify-end">
          <Button :disabled="isLoading" @click="loadHealthStatus">
            <RefreshCw class="h-4 w-4 mr-2" />
            Retry Health Check
          </Button>
        </div>
      </div>

      <DialogFooter>
        <Button variant="outline" @click="$emit('close')"> Close </Button>
        <Button
          variant="outline"
          :disabled="isLoading"
          @click="loadHealthStatus"
        >
          <RefreshCw :class="['h-4 w-4 mr-2', isLoading && 'animate-spin']" />
          Refresh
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
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import PluginService from "@/services/plugin.service";
import type { PluginHealthDto } from "@/services/plugin.service";

interface Props {
  open: boolean;
  pluginId: string;
  orgId: string;
  calendarId?: string;
}

const props = defineProps<Props>();
defineEmits<{
  close: [];
}>();

const healthStatus = ref<PluginHealthDto | null>(null);
const isLoading = ref(false);
const error = ref<string | null>(null);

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
        props.pluginId,
      );
    } else {
      healthStatus.value = await PluginService.checkHealthForOrganization(
        props.orgId,
        props.pluginId,
      );
    }
  } catch (err: any) {
    error.value = err.message || "Failed to check plugin health";
  } finally {
    isLoading.value = false;
  }
}
</script>
