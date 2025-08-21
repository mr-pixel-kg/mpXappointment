<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold tracking-tight">Plugin Management</h1>
        <p class="text-muted-foreground mt-2">
          Manage organization-level plugin integrations and external calendar
          connections. These provide credentials and base configuration for
          calendar-specific settings.
        </p>
      </div>
      <div class="flex items-center gap-3">
        <Button
          variant="outline"
          size="sm"
          :disabled="isLoading"
          @click="loadData"
        >
          <RefreshCw :class="['h-4 w-4', isLoading && 'animate-spin']" />
          Refresh
        </Button>
        <Button
          v-if="availablePlugins.length > 0"
          class="gap-2"
          :disabled="isLoading"
          @click="showAddPluginDialog = true"
        >
          <Plus class="h-4 w-4" />
          Add Plugin
        </Button>
      </div>
    </div>

    <Alert v-if="error && !isLoading" variant="destructive" class="mb-6">
      <AlertCircle class="h-4 w-4" />
      <AlertTitle>Error Loading Plugins</AlertTitle>
      <AlertDescription>
        {{ error }}
        <Button variant="outline" size="sm" class="ml-3" @click="loadData">
          Try Again
        </Button>
      </AlertDescription>
    </Alert>

    <div v-if="isLoading && !configuredPlugins.length" class="space-y-4">
      <Skeleton class="h-32 w-full" />
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Skeleton v-for="i in 4" :key="i" class="h-48 w-full" />
      </div>
    </div>
    <Card v-if="healthSummary && configuredPlugins.length > 0">
      <CardHeader>
        <CardTitle class="flex items-center gap-2">
          <Activity class="h-5 w-5" />
          Plugin Health Overview
        </CardTitle>
        <p class="text-sm text-muted-foreground mt-1">
          Real-time status of your organization's plugin integrations
        </p>
      </CardHeader>
      <CardContent>
        <div class="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div class="text-center p-4 bg-muted/30 rounded-lg">
            <div class="text-2xl font-bold">
              {{ healthSummary.totalPlugins }}
            </div>
            <div class="text-sm text-muted-foreground">Total Plugins</div>
          </div>
          <div
            class="text-center p-4 bg-green-50 dark:bg-green-950/20 rounded-lg"
          >
            <div class="text-2xl font-bold text-green-600 dark:text-green-400">
              {{ healthSummary.healthyPlugins }}
            </div>
            <div class="text-sm text-muted-foreground">Healthy</div>
          </div>
          <div
            class="text-center p-4 bg-yellow-50 dark:bg-yellow-950/20 rounded-lg"
          >
            <div
              class="text-2xl font-bold text-yellow-600 dark:text-yellow-400"
            >
              {{ healthSummary.degradedPlugins }}
            </div>
            <div class="text-sm text-muted-foreground">Degraded</div>
          </div>
          <div class="text-center p-4 bg-red-50 dark:bg-red-950/20 rounded-lg">
            <div class="text-2xl font-bold text-red-600 dark:text-red-400">
              {{ healthSummary.unhealthyPlugins }}
            </div>
            <div class="text-sm text-muted-foreground">Unhealthy</div>
          </div>
          <div
            class="text-center p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg"
          >
            <div class="flex items-center justify-center gap-1">
              <div
                :class="[
                  'h-3 w-3 rounded-full',
                  healthSummary.unhealthyPlugins > 0
                    ? 'bg-red-500'
                    : healthSummary.unknownPlugins > 0
                      ? 'bg-yellow-500'
                      : 'bg-green-500',
                ]"
              />
              <span class="text-xl font-bold capitalize">
                {{
                  healthSummary.unhealthyPlugins > 0
                    ? "Unhealthy"
                    : healthSummary.unknownPlugins > 0
                      ? "Unknown"
                      : "Healthy"
                }}
              </span>
            </div>
            <div class="text-sm text-muted-foreground">Overall Status</div>
          </div>
        </div>
      </CardContent>
    </Card>

    <div v-if="availablePlugins.length > 0 && configuredPlugins.length === 0">
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-lg font-semibold">Available Plugins</h2>
        <Badge variant="outline">{{ availablePlugins.length }} available</Badge>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card
          v-for="plugin in availablePlugins"
          :key="plugin.name"
          class="cursor-pointer border-dashed hover:border-solid hover:border-primary/50"
          @click="configurePlugin"
        >
          <CardHeader>
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <div class="p-2 bg-primary/10 rounded-lg">
                  <Puzzle class="h-5 w-5 text-primary" />
                </div>
                <div>
                  <CardTitle class="text-base">{{
                    formatPluginName(plugin.name)
                  }}</CardTitle>
                  <Badge variant="secondary" class="text-xs"
                    >v{{ plugin.version }}</Badge
                  >
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div class="space-y-3">
              <p class="text-sm text-muted-foreground">Supported Features:</p>
              <div class="flex flex-wrap gap-1">
                <Badge
                  v-for="feature in plugin.supportedFeatures.slice(0, 3)"
                  :key="feature"
                  variant="outline"
                  class="text-xs"
                >
                  {{ formatFeatureName(feature) }}
                </Badge>
                <Badge
                  v-if="plugin.supportedFeatures.length > 3"
                  variant="outline"
                  class="text-xs"
                >
                  +{{ plugin.supportedFeatures.length - 3 }} more
                </Badge>
              </div>
            </div>
          </CardContent>
          <CardFooter>
            <Button class="w-full" variant="outline">
              <Plus class="h-4 w-4 mr-2" />
              Configure Plugin
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>

    <div v-if="configuredPlugins.length > 0">
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-lg font-semibold">Organization Plugins</h2>
        <Badge variant="outline"
          >{{ configuredPlugins.length }} configured</Badge
        >
      </div>

      <div class="space-y-4">
        <Card v-for="config in configuredPlugins" :key="config.id">
          <CardHeader>
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <div class="p-2 bg-primary/10 rounded-lg">
                  <Puzzle class="h-5 w-5 text-primary" />
                </div>
                <div>
                  <CardTitle class="text-lg">{{
                    formatPluginName(config.pluginName)
                  }}</CardTitle>
                  <p class="text-sm text-muted-foreground">
                    Organization-level configuration • {{ config.pluginName }}
                  </p>
                </div>
              </div>
              <div class="flex items-center gap-2">
                <Badge :variant="config.enabled ? 'default' : 'secondary'">
                  {{ config.enabled ? "Enabled" : "Disabled" }}
                </Badge>
                <Badge
                  :variant="
                    getHealthStatus(config.pluginName) === 'healthy'
                      ? 'default'
                      : getHealthStatus(config.pluginName) === 'unhealthy'
                        ? 'destructive'
                        : 'secondary'
                  "
                  class="text-xs"
                >
                  {{ getHealthStatus(config.pluginName) || "Unknown" }}
                </Badge>
                <DropdownMenu>
                  <DropdownMenuTrigger as-child>
                    <Button variant="ghost" size="icon">
                      <MoreHorizontal class="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem @click="editPlugin(config)">
                      <Settings class="h-4 w-4 mr-2" />
                      Configure
                    </DropdownMenuItem>
                    <DropdownMenuItem @click="testConnection(config)">
                      <TestTube class="h-4 w-4 mr-2" />
                      Test Connection
                    </DropdownMenuItem>
                    <DropdownMenuItem @click="viewHealth(config)">
                      <Activity class="h-4 w-4 mr-2" />
                      View Health
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      :class="
                        config.enabled ? 'text-orange-600' : 'text-green-600'
                      "
                      @click="togglePlugin(config)"
                    >
                      <Power class="h-4 w-4 mr-2" />
                      {{ config.enabled ? "Disable" : "Enable" }}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      class="text-red-600"
                      @click="deletePlugin(config)"
                    >
                      <Trash2 class="h-4 w-4 mr-2" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div class="space-y-1">
                <span class="font-medium text-muted-foreground"
                  >Max Retries:</span
                >
                <Badge variant="outline" class="text-xs">
                  {{ config.maxRetries || 3 }}
                </Badge>
              </div>
              <div class="space-y-1">
                <span class="font-medium text-muted-foreground"
                  >Last Updated:</span
                >
                <span class="text-xs">
                  {{ formatDate(config.updatedAt) }}
                </span>
              </div>
              <div class="space-y-1">
                <span class="font-medium text-muted-foreground">Created:</span>
                <span class="text-xs">
                  {{ formatDate(config.createdAt) }}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>

    <Card
      v-if="configuredPlugins.length === 0 && availablePlugins.length === 0"
      class="border-dashed"
    >
      <CardContent class="flex flex-col items-center justify-center py-12">
        <div class="p-4 bg-muted rounded-full mb-4">
          <Puzzle class="h-8 w-8 text-muted-foreground" />
        </div>
        <h3 class="text-lg font-semibold mb-2">No plugins available</h3>
        <p class="text-muted-foreground text-center max-w-sm">
          No plugins are currently available for configuration. Contact your
          system administrator to install plugins.
        </p>
      </CardContent>
    </Card>

    <Card
      v-else-if="configuredPlugins.length === 0 && availablePlugins.length > 0"
      class="border-dashed"
    >
      <CardContent class="flex flex-col items-center justify-center py-12">
        <div class="p-4 bg-primary/10 rounded-full mb-4">
          <Puzzle class="h-8 w-8 text-primary" />
        </div>
        <h3 class="text-lg font-semibold mb-2">Get started with plugins</h3>
        <p class="text-muted-foreground text-center max-w-sm mb-4">
          Configure organization-level plugins to provide credentials and base
          settings for your calendars.
        </p>
        <Button class="gap-2" @click="showAddPluginDialog = true">
          <Plus class="h-4 w-4" />
          Configure Your First Plugin
        </Button>
      </CardContent>
    </Card>

    <PluginConfigDialog
      v-if="showAddPluginDialog"
      :open="showAddPluginDialog"
      :available-plugins="availablePlugins"
      @close="showAddPluginDialog = false"
      @success="handlePluginConfigured"
    />

    <PluginConfigDialog
      v-if="showEditPluginDialog && editingPlugin"
      :open="showEditPluginDialog"
      :plugin-config="editingPlugin"
      :available-plugins="availablePlugins"
      @close="showEditPluginDialog = false"
      @success="handlePluginConfigured"
    />

    <PluginHealthDialog
      v-if="showHealthDialog && selectedPlugin"
      :open="showHealthDialog"
      :plugin-name="selectedPlugin.pluginName"
      @close="showHealthDialog = false"
    />

    <div v-if="configuredPlugins.length > 0" class="mt-8">
      <PluginActivityLog :organization-id="orgId" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import { useRoute } from "vue-router";
import { toast } from "vue-sonner";
import {
  Plus,
  Puzzle,
  Activity,
  Settings,
  TestTube,
  Power,
  Trash2,
  MoreHorizontal,
  RefreshCw,
  AlertCircle,
} from "lucide-vue-next";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import PluginConfigDialog from "@/components/modules/plugins/PluginConfigDialog.vue";
import PluginHealthDialog from "@/components/modules/plugins/PluginHealthDialog.vue";
import PluginActivityLog from "@/components/modules/plugins/PluginActivityLog.vue";
import PluginService from "@/services/plugin.service";
import type {
  PluginInfo,
  PluginConfig,
  PluginHealthSummary,
  PluginHealth,
} from "@/types/plugin.types";

const route = useRoute();
const orgId = computed(() => route.params.orgId as string);

const availablePlugins = ref<PluginInfo[]>([]);
const configuredPlugins = ref<PluginConfig[]>([]);
const healthSummary = ref<PluginHealthSummary | null>(null);
const pluginHealthMap = ref<Map<string, PluginHealth>>(new Map());

const showAddPluginDialog = ref(false);
const showEditPluginDialog = ref(false);
const showHealthDialog = ref(false);
const editingPlugin = ref<PluginConfig | null>(null);
const selectedPlugin = ref<PluginConfig | null>(null);

const isLoading = ref(false);
const error = ref<string | null>(null);
onMounted(() => {
  loadData();
});

async function loadData() {
  isLoading.value = true;
  error.value = null;
  try {
    await Promise.all([loadAvailablePlugins(), loadConfiguredPlugins()]);

    await loadHealthSummary();
  } catch (err: any) {
    error.value = err.message || "Unknown error";
    toast.error("Failed to load plugin data", {
      description: err.message || "Unknown error",
    });
  } finally {
    isLoading.value = false;
  }
}

async function loadAvailablePlugins() {
  try {
    availablePlugins.value = await PluginService.getAvailablePlugins(
      orgId.value,
    );
  } catch (err: any) {
    console.warn("Failed to load available plugins:", err);
  }
}

async function loadConfiguredPlugins() {
  try {
    configuredPlugins.value = await PluginService.getPluginConfigs(orgId.value);
  } catch (err: any) {
    console.warn("Failed to load configured plugins:", err);
  }
}

async function loadHealthSummary() {
  try {
    healthSummary.value = await PluginService.getHealthSummary(orgId.value);
    console.log(healthSummary.value);
    pluginHealthMap.value.clear();

    const healthPromises = configuredPlugins.value.map(async (config) => {
      try {
        const health = await PluginService.getPluginHealth(
          orgId.value,
          config.pluginName,
        );
        pluginHealthMap.value.set(config.pluginName, health);
      } catch (err) {
        console.warn(
          `Failed to load health for plugin ${config.pluginName}:`,
          err,
        );
      }
    });

    await Promise.all(healthPromises);
  } catch (err: any) {
    console.warn("Failed to load health summary:", err);
  }
}

function configurePlugin() {
  showAddPluginDialog.value = true;
}

function editPlugin(config: PluginConfig) {
  editingPlugin.value = config;
  showEditPluginDialog.value = true;
}

function viewHealth(config: PluginConfig) {
  selectedPlugin.value = config;
  showHealthDialog.value = true;
}

async function testConnection(config: PluginConfig) {
  try {
    const result = await PluginService.testPluginConnection(
      orgId.value,
      config.pluginName,
    );

    if (result.success) {
      toast.success("Connection test successful", {
        description: result.message,
      });
    } else {
      toast.error("Connection test failed", {
        description: result.message,
      });
    }
  } catch (err: any) {
    toast.error("Connection test failed", {
      description: err.message || "Unknown error",
    });
  }
}

async function togglePlugin(config: PluginConfig) {
  try {
    if (config.enabled) {
      await PluginService.disablePlugin(orgId.value, config.pluginName);
      toast.success("Plugin disabled successfully");
    } else {
      await PluginService.enablePlugin(orgId.value, config.pluginName);
      toast.success("Plugin enabled successfully");
    }
    await Promise.all([loadConfiguredPlugins(), loadHealthSummary()]);
  } catch (err: any) {
    toast.error(`Failed to ${config.enabled ? "disable" : "enable"} plugin`, {
      description: err.message || "Unknown error",
    });
  }
}

async function deletePlugin(config: PluginConfig) {
  if (
    !confirm(
      `Are you sure you want to delete the ${formatPluginName(config.pluginName)} plugin configuration?`,
    )
  ) {
    return;
  }

  try {
    await PluginService.deletePluginConfig(orgId.value, config.pluginName);
    toast.success("Plugin configuration deleted successfully");
    await loadData();
  } catch (err: any) {
    toast.error("Failed to delete plugin configuration", {
      description: err.message || "Unknown error",
    });
  }
}

async function handlePluginConfigured() {
  showAddPluginDialog.value = false;
  showEditPluginDialog.value = false;
  editingPlugin.value = null;
  await loadData();
}

function formatPluginName(name: string): string {
  return name
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function formatFeatureName(feature: string): string {
  return feature
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString();
}

function getHealthStatus(pluginName: string): string | null {
  return pluginHealthMap.value.get(pluginName)?.health.status || null;
}
</script>
