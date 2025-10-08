<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold tracking-tight">Plugin Management</h1>
        <p class="text-muted-foreground mt-2">
          Activate and manage plugin integrations for your organization. Plugins
          provide extended functionality like calendar sync, notifications, and
          automation.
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
          @click="showActivatePluginDialog = true"
        >
          <Plus class="h-4 w-4" />
          Activate Plugin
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

    <div v-if="isLoading && !activatedPlugins.length" class="space-y-4">
      <Skeleton class="h-32 w-full" />
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Skeleton v-for="i in 4" :key="i" class="h-48 w-full" />
      </div>
    </div>

    <Card v-if="usageStats && activatedPlugins.length > 0">
      <CardHeader>
        <CardTitle class="flex items-center gap-2">
          <Activity class="h-5 w-5" />
          Organization Plugin Usage
        </CardTitle>
        <p class="text-sm text-muted-foreground mt-1">
          Active plugins across your organization
        </p>
      </CardHeader>
      <CardContent>
        <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div class="text-center p-4 bg-muted/30 rounded-lg">
            <div class="text-2xl font-bold">
              {{ usageStats.totalActive }}
            </div>
            <div class="text-sm text-muted-foreground">Total Active</div>
          </div>
          <div
            v-for="(count, category) in usageStats.byCategory"
            :key="category"
            class="text-center p-4 bg-primary/5 rounded-lg"
          >
            <div class="text-2xl font-bold text-primary">
              {{ count }}
            </div>
            <div class="text-sm text-muted-foreground capitalize">
              {{ formatCategory(category) }}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>

    <div v-if="activatedPlugins.length > 0">
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-lg font-semibold">Activated Plugins</h2>
        <Badge variant="outline">{{ activatedPlugins.length }} active</Badge>
      </div>

      <div class="space-y-4">
        <Card v-for="plugin in activatedPlugins" :key="plugin.id">
          <CardHeader>
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <div class="p-2 bg-primary/10 rounded-lg">
                  <Puzzle class="h-5 w-5 text-primary" />
                </div>
                <div>
                  <CardTitle class="text-lg">{{ plugin.name }}</CardTitle>
                  <p class="text-sm text-muted-foreground">
                    v{{ plugin.version }} • {{ plugin.description }}
                  </p>
                </div>
              </div>
              <div class="flex items-center gap-2">
                <Badge
                  :variant="
                    isPluginEnabledForOrg(plugin) ? 'default' : 'secondary'
                  "
                >
                  {{ isPluginEnabledForOrg(plugin) ? "Enabled" : "Disabled" }}
                </Badge>
                <Badge variant="outline" class="text-xs capitalize">
                  {{ plugin.category.replace("_", " ") }}
                </Badge>
                <DropdownMenu>
                  <DropdownMenuTrigger as-child>
                    <Button variant="ghost" size="icon">
                      <MoreHorizontal class="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem @click="editConfig(plugin)">
                      <Settings class="h-4 w-4 mr-2" />
                      Edit Configuration
                    </DropdownMenuItem>
                    <DropdownMenuItem @click="viewHealth(plugin)">
                      <Activity class="h-4 w-4 mr-2" />
                      Check Health
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      class="text-red-600"
                      @click="removePlugin(plugin)"
                    >
                      <Power class="h-4 w-4 mr-2" />
                      Remove Plugin
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div class="space-y-2">
              <div class="flex flex-wrap gap-2">
                <Badge
                  v-for="activation in plugin.activations"
                  :key="activation.id"
                  variant="outline"
                  class="text-xs"
                >
                  <span class="capitalize">{{ activation.scope }}</span>
                  <span v-if="activation.calendarId" class="ml-1">
                    (Calendar)
                  </span>
                </Badge>
              </div>
              <div class="text-xs text-muted-foreground">
                Activated:
                {{
                  formatDate(
                    getOrgActivation(plugin)?.activatedAt || new Date(),
                  )
                }}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>

    <div
      v-if="
        unactivatedPlugins.length > 0 ||
        (availablePlugins.length > 0 && activatedPlugins.length === 0)
      "
    >
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-lg font-semibold">Available Plugins</h2>
        <Badge variant="outline"
          >{{ unactivatedPlugins.length }} available</Badge
        >
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card
          v-for="plugin in unactivatedPlugins"
          :key="plugin.id"
          class="cursor-pointer border-dashed hover:border-solid hover:border-primary/50"
          @click="activatePluginFromAvailable(plugin)"
        >
          <CardHeader>
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <div class="p-2 bg-primary/10 rounded-lg">
                  <Puzzle class="h-5 w-5 text-primary" />
                </div>
                <div>
                  <CardTitle class="text-base">{{ plugin.name }}</CardTitle>
                  <Badge variant="secondary" class="text-xs"
                    >v{{ plugin.version }}</Badge
                  >
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div class="space-y-3">
              <p class="text-sm text-muted-foreground">
                {{ plugin.description }}
              </p>
              <div class="flex flex-wrap gap-1">
                <Badge variant="outline" class="text-xs capitalize">
                  {{ plugin.category.replace("_", " ") }}
                </Badge>
              </div>
            </div>
          </CardContent>
          <CardFooter>
            <Button class="w-full" variant="outline">
              <Plus class="h-4 w-4 mr-2" />
              Activate Plugin
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>

    <Card
      v-if="availablePlugins.length === 0 && !isLoading"
      class="border-dashed"
    >
      <CardContent class="flex flex-col items-center justify-center py-12">
        <div class="p-4 bg-muted rounded-full mb-4">
          <Puzzle class="h-8 w-8 text-muted-foreground" />
        </div>
        <h3 class="text-lg font-semibold mb-2">No plugins available</h3>
        <p class="text-muted-foreground text-center max-w-sm">
          No plugins are currently available for activation. Contact your system
          administrator to install plugins.
        </p>
      </CardContent>
    </Card>

    <PluginActivationDialog
      v-if="showActivatePluginDialog"
      :open="showActivatePluginDialog"
      :available-plugins="unactivatedPlugins"
      :org-id="orgId"
      @close="showActivatePluginDialog = false"
      @success="handlePluginActivated"
    />

    <PluginConfigEditDialog
      v-if="showEditConfigDialog && selectedPlugin"
      :open="showEditConfigDialog"
      :plugin="selectedPlugin"
      :org-id="orgId"
      @close="showEditConfigDialog = false"
      @success="handleConfigUpdated"
    />

    <PluginHealthDialog
      v-if="showHealthDialog && selectedPlugin"
      :open="showHealthDialog"
      :plugin-id="selectedPlugin.id"
      :org-id="orgId"
      @close="showHealthDialog = false"
    />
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
  Power,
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
import PluginActivationDialog from "@/components/modules/organization/plugins/PluginActivationDialog.vue";
import PluginConfigEditDialog from "@/components/modules/plugins/PluginConfigEditDialog.vue";
import PluginHealthDialog from "@/components/modules/plugins/PluginHealthDialog.vue";
import PluginService from "@/services/plugin.service";
import type {
  PluginDto,
  OrganizationUsageDto,
} from "@/services/plugin.service";

const route = useRoute();
const orgId = computed(() => route.params.orgId as string);

const availablePlugins = ref<PluginDto[]>([]);
const usageStats = ref<OrganizationUsageDto | null>(null);

const showActivatePluginDialog = ref(false);
const showEditConfigDialog = ref(false);
const showHealthDialog = ref(false);
const selectedPlugin = ref<PluginDto | null>(null);

const isLoading = ref(false);
const error = ref<string | null>(null);

const activatedPlugins = computed(() =>
  availablePlugins.value.filter((p) =>
    p.activations.some((a) => a.scope === "organization"),
  ),
);

const unactivatedPlugins = computed(() =>
  availablePlugins.value.filter(
    (p) => !p.activations.some((a) => a.scope === "organization"),
  ),
);

onMounted(() => {
  loadData();
});

async function loadData() {
  isLoading.value = true;
  error.value = null;
  try {
    await Promise.all([loadAvailablePlugins(), loadUsageStats()]);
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
    throw err;
  }
}

async function loadUsageStats() {
  try {
    usageStats.value = await PluginService.getOrganizationUsage(orgId.value);
  } catch (err: any) {
    console.warn("fail to load usag stats:", err);
  }
}

function activatePluginFromAvailable(plugin: PluginDto) {
  selectedPlugin.value = plugin;
  showActivatePluginDialog.value = true;
}

function editConfig(plugin: PluginDto) {
  selectedPlugin.value = plugin;
  showEditConfigDialog.value = true;
}

function viewHealth(plugin: PluginDto) {
  selectedPlugin.value = plugin;
  showHealthDialog.value = true;
}

async function handleConfigUpdated() {
  showEditConfigDialog.value = false;
  selectedPlugin.value = null;
  await loadData();
}

async function removePlugin(plugin: PluginDto) {
  if (
    !confirm(
      `Are you sure you want to remove the ${plugin.name} plugin? This will permanently delete all plugin data and configuration from your organization. This action cannot be undone.`,
    )
  ) {
    return;
  }

  try {
    await PluginService.removePluginFromOrganization(orgId.value, plugin.id);
    toast.success("Plugin removed successfully");
    await loadData();
  } catch (err: any) {
    toast.error("Failed to remove plugin", {
      description: err.message || "Unknown error",
    });
  }
}

async function handlePluginActivated() {
  showActivatePluginDialog.value = false;
  selectedPlugin.value = null;
  await loadData();
}

function isPluginEnabledForOrg(plugin: PluginDto): boolean {
  const orgActivation = plugin.activations.find(
    (a) => a.scope === "organization",
  );
  return orgActivation?.enabled || false;
}

function getOrgActivation(plugin: PluginDto) {
  return plugin.activations.find((a) => a.scope === "organization");
}

function formatCategory(category: string): string {
  return category.replace(/_/g, " ");
}

function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString();
}
</script>
