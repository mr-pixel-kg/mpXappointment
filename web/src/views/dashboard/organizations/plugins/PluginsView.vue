<template>
  <div class="space-y-6">
    <div
      class="relative overflow-hidden rounded-lg bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-8 border"
    >
      <div class="relative z-10">
        <div class="flex items-start justify-between">
          <div class="space-y-2">
            <h1
              class="text-3xl font-bold tracking-tight flex items-center gap-3"
            >
              <div class="p-2 bg-primary/10 rounded-lg">
                <Store class="h-8 w-8 text-primary" />
              </div>
              Plugin Store
            </h1>
            <p class="text-muted-foreground max-w-2xl">
              Discover and manage powerful integrations to extend your
              organization's capabilities. Seamlessly connect with third-party
              services and automate your workflows.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            :disabled="isLoading"
            @click="loadData"
          >
            <RefreshCw :class="['h-4 w-4 mr-2', isLoading && 'animate-spin']" />
            Refresh
          </Button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
          <Card>
            <CardContent class="p-4">
              <div class="flex items-center gap-3">
                <div class="p-2 bg-blue-100 dark:bg-blue-950 rounded-lg">
                  <Package class="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <div class="text-2xl font-bold">
                    {{ usageStats?.totalRegistered || availablePlugins.length }}
                  </div>
                  <div class="text-xs text-muted-foreground">
                    Total Available
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent class="p-4">
              <div class="flex items-center gap-3">
                <div class="p-2 bg-green-100 dark:bg-green-950 rounded-lg">
                  <CheckCircle
                    class="h-5 w-5 text-green-600 dark:text-green-400"
                  />
                </div>
                <div>
                  <div
                    class="text-2xl font-bold text-green-600 dark:text-green-400"
                  >
                    {{ pluginsByStatus.active.length }}
                  </div>
                  <div class="text-xs text-muted-foreground">
                    Active Plugins
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent class="p-4">
              <div class="flex items-center gap-3">
                <div class="p-2 bg-purple-100 dark:bg-purple-950 rounded-lg">
                  <Download
                    class="h-5 w-5 text-purple-600 dark:text-purple-400"
                  />
                </div>
                <div>
                  <div class="text-2xl font-bold">
                    {{ pluginsByStatus.installed.length }}
                  </div>
                  <div class="text-xs text-muted-foreground">Installed</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent class="p-4">
              <div class="flex items-center gap-3">
                <div class="p-2 bg-orange-100 dark:bg-orange-950 rounded-lg">
                  <Sparkles
                    class="h-5 w-5 text-orange-600 dark:text-orange-400"
                  />
                </div>
                <div>
                  <div class="text-2xl font-bold">
                    {{ pluginsByStatus.available.length }}
                  </div>
                  <div class="text-xs text-muted-foreground">Discover New</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>

    <Alert v-if="error && !isLoading" variant="destructive">
      <AlertCircle class="h-4 w-4" />
      <AlertTitle>Error Loading Plugins</AlertTitle>
      <AlertDescription>
        {{ error }}
        <Button variant="outline" size="sm" class="ml-3" @click="loadData">
          Try Again
        </Button>
      </AlertDescription>
    </Alert>

    <PluginStoreFilters
      v-model:search-query="searchQuery"
      v-model:selected-category="selectedCategory"
      v-model:selected-status="selectedStatus"
      v-model:sort-by="sortBy"
      :has-active-filters="hasActiveFilters"
      :category-counts="categoryCounts"
      :status-counts="{
        all: availablePlugins.length,
        installed: pluginsByStatus.installed.length,
        available: pluginsByStatus.available.length,
      }"
      @reset-filters="resetFilters"
    />

    <div v-if="isLoading && !availablePlugins.length" class="space-y-4">
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Skeleton v-for="i in 6" :key="i" class="h-[320px] w-full" />
      </div>
    </div>

    <div class="min-h-[32px] flex items-center justify-between">
      <p
        v-if="!isLoading && filteredPlugins.length > 0"
        class="text-sm text-muted-foreground"
      >
        Showing
        <span class="font-semibold text-foreground">{{
          filteredPlugins.length
        }}</span>
        {{ filteredPlugins.length === 1 ? "plugin" : "plugins" }}
        <span v-if="hasActiveFilters">matching your filters</span>
      </p>
    </div>

    <div
      v-if="!isLoading && filteredPlugins.length > 0"
      class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
    >
      <PluginStoreCard
        v-for="plugin in filteredPlugins"
        :key="plugin.id"
        :plugin="plugin"
        scope="organization"
        @install="activatePluginFromCard(plugin)"
        @configure="configurePlugin(plugin)"
        @activate="activatePlugin(plugin)"
        @uninstall="removePlugin(plugin)"
        @view-details="viewPluginDetails(plugin)"
        @check-health="checkPluginHealth(plugin)"
      />
    </div>

    <Card
      v-if="!isLoading && filteredPlugins.length === 0 && hasActiveFilters"
      class="border-dashed"
    >
      <CardContent class="flex flex-col items-center justify-center py-16">
        <div class="p-4 bg-muted rounded-full mb-4">
          <Search class="h-8 w-8 text-muted-foreground" />
        </div>
        <h3 class="text-lg font-semibold mb-2">No plugins found</h3>
        <p class="text-muted-foreground text-center max-w-sm mb-4">
          We couldn't find any plugins matching your current filters. Try
          adjusting your search criteria.
        </p>
        <Button variant="outline" @click="resetFilters">
          <X class="h-4 w-4 mr-2" />
          Clear Filters
        </Button>
      </CardContent>
    </Card>

    <Card
      v-if="!isLoading && availablePlugins.length === 0 && !hasActiveFilters"
      class="border-dashed"
    >
      <CardContent class="flex flex-col items-center justify-center py-16">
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
      v-if="showActivatePluginDialog && selectedPlugin"
      :open="showActivatePluginDialog"
      :available-plugins="[selectedPlugin]"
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
      :plugin="selectedPlugin"
      :org-id="orgId"
      @close="showHealthDialog = false"
    />

    <PluginDetailView
      v-if="showDetailView && selectedPlugin"
      :open="showDetailView"
      :plugin="selectedPlugin"
      scope="organization"
      @close="showDetailView = false"
      @install="activatePluginFromCard(selectedPlugin)"
      @configure="configurePlugin(selectedPlugin)"
      @activate="activatePlugin(selectedPlugin)"
      @uninstall="removePlugin(selectedPlugin)"
      @check-health="checkPluginHealth(selectedPlugin)"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import { useRoute } from "vue-router";
import { toast } from "vue-sonner";
import {
  Store,
  RefreshCw,
  AlertCircle,
  Package,
  CheckCircle,
  Download,
  Sparkles,
  Puzzle,
  Search,
  X,
} from "lucide-vue-next";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

import PluginStoreCard from "@/components/modules/plugins/PluginStoreCard.vue";
import PluginStoreFilters from "@/components/modules/plugins/PluginStoreFilters.vue";
import PluginDetailView from "@/components/modules/plugins/PluginDetailView.vue";
import PluginActivationDialog from "@/components/modules/organization/plugins/PluginActivationDialog.vue";
import PluginConfigEditDialog from "@/components/modules/plugins/PluginConfigEditDialog.vue";
import PluginHealthDialog from "@/components/modules/plugins/PluginHealthDialog.vue";

import PluginService from "@/services/plugin.service";
import type {
  PluginDto,
  OrganizationUsageDto,
} from "@/services/plugin.service";
import { usePluginFilters } from "@/composables/UsePluginFilters.ts";

const route = useRoute();
const orgId = computed(() => route.params.orgId as string);

const availablePlugins = ref<PluginDto[]>([]);
const usageStats = ref<OrganizationUsageDto | null>(null);

const showActivatePluginDialog = ref(false);
const showEditConfigDialog = ref(false);
const showHealthDialog = ref(false);
const showDetailView = ref(false);
const selectedPlugin = ref<PluginDto | null>(null);

const isLoading = ref(false);
const error = ref<string | null>(null);

const {
  searchQuery,
  selectedCategory,
  selectedStatus,
  sortBy,
  filteredPlugins,
  pluginsByStatus,
  categoryCounts,
  hasActiveFilters,
  resetFilters,
} = usePluginFilters(availablePlugins, "organization");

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
    console.warn("Failed to load usage stats:", err);
  }
}

function viewPluginDetails(plugin: PluginDto) {
  selectedPlugin.value = plugin;
  showDetailView.value = true;
}

function activatePluginFromCard(plugin: PluginDto) {
  selectedPlugin.value = plugin;
  showActivatePluginDialog.value = true;
}

function configurePlugin(plugin: PluginDto) {
  selectedPlugin.value = plugin;
  showEditConfigDialog.value = true;
}

function activatePlugin(plugin: PluginDto) {
  configurePlugin(plugin);
}

function checkPluginHealth(plugin: PluginDto) {
  selectedPlugin.value = plugin;
  showHealthDialog.value = true;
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
  showDetailView.value = false;
  selectedPlugin.value = null;
  await loadData();
}

async function handleConfigUpdated() {
  showEditConfigDialog.value = false;
  selectedPlugin.value = null;
  await loadData();
}
</script>
