<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <h3 class="text-lg font-semibold">Plugin Configuration</h3>
        <p class="text-sm text-muted-foreground">
          Configure calendar-specific plugin settings and integrations.
        </p>
      </div>
      <Button
        v-if="availablePlugins.length > 0"
        class="gap-2"
        :disabled="!canManagePlugins || isLoading"
        @click="showActivatePluginDialog = true"
      >
        <Plus class="h-4 w-4" />
        Activate Plugin
      </Button>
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
      <Skeleton class="h-32 w-full" />
    </div>

    <!-- Activated Plugins -->
    <div v-if="activatedPlugins.length > 0">
      <div class="flex items-center justify-between mb-4">
        <h4 class="text-sm font-semibold">Calendar Plugins</h4>
        <Badge variant="outline">{{ activatedPlugins.length }} active</Badge>
      </div>

      <div class="space-y-4">
        <Card
          v-for="plugin in activatedPlugins"
          :key="plugin.id"
          :class="{ 'opacity-60': !canManagePlugins }"
        >
          <CardHeader>
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <div class="p-2 bg-primary/10 rounded-lg">
                  <Puzzle class="h-5 w-5 text-primary" />
                </div>
                <div>
                  <CardTitle class="text-base">{{ plugin.name }}</CardTitle>
                  <p class="text-sm text-muted-foreground">
                    v{{ plugin.version }} • {{ plugin.description }}
                  </p>
                </div>
              </div>
              <div class="flex items-center gap-2">
                <Badge
                  :variant="
                    isPluginEnabledForCalendar(plugin) ? 'default' : 'secondary'
                  "
                >
                  {{
                    isPluginEnabledForCalendar(plugin) ? "Enabled" : "Disabled"
                  }}
                </Badge>
                <DropdownMenu>
                  <DropdownMenuTrigger as-child>
                    <Button
                      variant="ghost"
                      size="icon"
                      :disabled="!canManagePlugins"
                    >
                      <MoreHorizontal class="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      :disabled="!canManagePlugins"
                      @click="editConfig(plugin)"
                    >
                      <Settings class="h-4 w-4 mr-2" />
                      Edit Configuration
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      :disabled="!canManagePlugins"
                      @click="viewHealth(plugin)"
                    >
                      <Activity class="h-4 w-4 mr-2" />
                      Check Health
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      :disabled="!canManagePlugins"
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
              <div class="text-xs text-muted-foreground">
                Activated:
                {{
                  formatDate(
                    getCalendarActivation(plugin)?.activatedAt || new Date(),
                  )
                }}
              </div>
              <div
                v-if="hasInheritedConfig(plugin)"
                class="text-xs text-muted-foreground flex items-center gap-1"
              >
                <span
                  class="inline-block w-1.5 h-1.5 rounded-full bg-blue-500"
                ></span>
                Inherits configuration from organization level
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>

    <!-- Available Plugins (not yet activated) -->
    <div v-if="unactivatedPlugins.length > 0">
      <div class="flex items-center justify-between mb-4">
        <h4 class="text-sm font-semibold">Available Plugins</h4>
        <Badge variant="outline"
          >{{ unactivatedPlugins.length }} available</Badge
        >
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  <CardTitle class="text-sm">{{ plugin.name }}</CardTitle>
                  <Badge variant="secondary" class="text-xs mt-1"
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
            </div>
          </CardContent>
          <CardFooter>
            <Button
              class="w-full"
              variant="outline"
              :disabled="!canManagePlugins"
            >
              <Plus class="h-4 w-4 mr-2" />
              Activate for Calendar
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>

    <!-- Empty State -->
    <Card
      v-if="availablePlugins.length === 0 && !isLoading"
      class="border-dashed"
    >
      <CardContent class="flex flex-col items-center justify-center py-12">
        <div class="p-3 bg-muted rounded-full mb-4">
          <Puzzle class="h-8 w-8 text-muted-foreground" />
        </div>
        <h3 class="text-lg font-semibold mb-2">No plugins available</h3>
        <p class="text-muted-foreground text-center mb-4 max-w-sm">
          No plugins are available. Contact your administrator to activate
          organization-level plugins first.
        </p>
      </CardContent>
    </Card>

    <!-- Dialogs -->
    <CalendarPluginActivationDialog
      v-if="showActivatePluginDialog"
      :open="showActivatePluginDialog"
      :available-plugins="unactivatedPlugins"
      :org-id="orgId"
      :calendar-id="calendarId"
      @close="showActivatePluginDialog = false"
      @success="handlePluginActivated"
    />

    <PluginConfigEditDialog
      v-if="showEditConfigDialog && selectedPlugin"
      :open="showEditConfigDialog"
      :plugin="selectedPlugin"
      :org-id="orgId"
      :calendar-id="calendarId"
      @close="showEditConfigDialog = false"
      @success="handleConfigUpdated"
    />

    <PluginHealthDialog
      v-if="showHealthDialog && selectedPlugin"
      :open="showHealthDialog"
      :plugin-id="selectedPlugin.id"
      :org-id="orgId"
      :calendar-id="calendarId"
      @close="showHealthDialog = false"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
import { toast } from "vue-sonner";
import {
  Plus,
  Puzzle,
  Settings,
  Activity,
  Power,
  MoreHorizontal,
  AlertCircle,
} from "lucide-vue-next";
import { useRoute } from "vue-router";

import CalendarPluginActivationDialog from "./CalendarPluginActivationDialog.vue";
import PluginConfigEditDialog from "@/components/modules/plugins/PluginConfigEditDialog.vue";
import PluginHealthDialog from "@/components/modules/plugins/PluginHealthDialog.vue";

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
import PluginService from "@/services/plugin.service";
import type { PluginDto } from "@/services/plugin.service";
import { useAuthStore } from "@/stores/auth.store";
import { ContributorRole } from "@/services/contributor.service";
import CalendarService, { Calendar } from "@/services/calendar.service";

interface Props {
  calendarId: string;
}

const props = defineProps<Props>();

const route = useRoute();
const authStore = useAuthStore();
const calendar = ref<Calendar | null>(null);

const orgId = computed(() => route.params.orgId as string);

const availablePlugins = ref<PluginDto[]>([]);

const showActivatePluginDialog = ref(false);
const showEditConfigDialog = ref(false);
const showHealthDialog = ref(false);
const selectedPlugin = ref<PluginDto | null>(null);

const isLoading = ref(false);
const error = ref<string | null>(null);

const currentUserRole = computed(() => {
  if (!calendar.value || !authStore.user) return null;
  const contributor = calendar.value.contributors?.find(
    (c) => c.membership?.user?.id === authStore.user?.id,
  );
  return contributor?.role ?? null;
});

const canManagePlugins = computed(() => {
  const role = currentUserRole.value;
  return role === ContributorRole.CREATOR || role === ContributorRole.MANAGER;
});

// Computed: Plugins that have calendar-level activations
const activatedPlugins = computed(() =>
  availablePlugins.value.filter((p) =>
    p.activations.some(
      (a) => a.scope === "calendar" && a.calendarId === props.calendarId,
    ),
  ),
);

// Computed: Plugins that are not yet activated at calendar level
const unactivatedPlugins = computed(() =>
  availablePlugins.value.filter(
    (p) =>
      !p.activations.some(
        (a) => a.scope === "calendar" && a.calendarId === props.calendarId,
      ),
  ),
);

onMounted(async () => {
  try {
    calendar.value = await CalendarService.getById(
      orgId.value,
      props.calendarId,
    );
  } catch (err) {
    console.error("Failed to load calendar:", err);
  }
  await loadData();
});

async function loadData() {
  isLoading.value = true;
  error.value = null;
  try {
    await loadAvailablePlugins();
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
      `Are you sure you want to remove the ${plugin.name} plugin from this calendar? This will permanently delete all plugin data and configuration for this calendar. This action cannot be undone.`,
    )
  ) {
    return;
  }

  try {
    await PluginService.removePluginFromCalendar(
      orgId.value,
      props.calendarId,
      plugin.id,
    );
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

function isPluginEnabledForCalendar(plugin: PluginDto): boolean {
  const calendarActivation = plugin.activations.find(
    (a) => a.scope === "calendar" && a.calendarId === props.calendarId,
  );
  return calendarActivation?.enabled || false;
}

function getCalendarActivation(plugin: PluginDto) {
  return plugin.activations.find(
    (a) => a.scope === "calendar" && a.calendarId === props.calendarId,
  );
}

function hasInheritedConfig(plugin: PluginDto): boolean {
  // A plugin has inherited config if it's also activated at org level
  return plugin.activations.some((a) => a.scope === "organization");
}

function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString();
}
</script>
