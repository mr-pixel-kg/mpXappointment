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
        :disabled="!canManagePlugins"
        @click="showAddPluginDialog = true"
      >
        <Plus class="h-4 w-4" />
        Add Plugin
      </Button>
    </div>

    <div v-if="configuredPlugins.length > 0" class="space-y-4">
      <Card
        v-for="config in configuredPlugins"
        :key="config.id"
        :class="{ 'opacity-60': !canManagePlugins }"
      >
        <CardHeader>
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-3">
              <div class="p-2 bg-primary/10 rounded-lg">
                <Puzzle class="h-5 w-5 text-primary" />
              </div>
              <div>
                <CardTitle class="text-base">
                  {{ formatPluginName(config.pluginName) }}
                </CardTitle>
                <p class="text-sm text-muted-foreground">
                  Calendar-level configuration
                </p>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <Badge :variant="config.enabled ? 'default' : 'secondary'">
                {{ config.enabled ? "Enabled" : "Disabled" }}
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
                    @click="editPlugin(config)"
                  >
                    <Settings class="h-4 w-4 mr-2" />
                    Configure
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    :disabled="!canManagePlugins"
                    @click="testConnection(config)"
                  >
                    <TestTube class="h-4 w-4 mr-2" />
                    Test Connection
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    :disabled="!canManagePlugins"
                    :class="
                      config.enabled ? 'text-orange-600' : 'text-green-600'
                    "
                    @click="togglePlugin(config)"
                  >
                    <Power class="h-4 w-4 mr-2" />
                    {{ config.enabled ? "Disable" : "Enable" }}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    :disabled="!canManagePlugins"
                    class="text-red-600"
                    @click="deletePlugin(config)"
                  >
                    <Trash2 class="h-4 w-4 mr-2" />
                    Remove
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <span class="font-medium">Last Updated:</span>
              <span class="ml-2 text-muted-foreground">
                {{ formatDate(config.updatedAt) }}
              </span>
            </div>
            <div>
              <span class="font-medium">Settings:</span>
              <span class="ml-2 text-muted-foreground">
                {{ Object.keys(config.settings || {}).length }} configured
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>

    <Card v-if="configuredPlugins.length === 0" class="border-dashed">
      <CardContent class="flex flex-col items-center justify-center py-12">
        <div class="p-3 bg-muted rounded-full mb-4">
          <Puzzle class="h-8 w-8 text-muted-foreground" />
        </div>
        <h3 class="text-lg font-semibold mb-2">No plugins configured</h3>
        <p class="text-muted-foreground text-center mb-4 max-w-sm">
          Add calendar-level plugin configurations to enhance functionality and
          integrate with external services.
        </p>
        <Button
          v-if="availablePlugins.length > 0"
          class="gap-2"
          :disabled="!canManagePlugins"
          @click="showAddPluginDialog = true"
        >
          <Plus class="h-4 w-4" />
          Add Your First Plugin
        </Button>
        <p v-else class="text-sm text-muted-foreground">
          No plugins are available. Contact your administrator to configure
          organization-level plugins first.
        </p>
      </CardContent>
    </Card>

    <CalendarPluginConfigDialog
      v-if="showAddPluginDialog || showEditPluginDialog"
      :open="showAddPluginDialog || showEditPluginDialog"
      :calendar-id="calendarId"
      :available-plugins="availablePlugins"
      :plugin-config="editingPlugin"
      @close="closeDialogs"
      @success="handlePluginConfigured"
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
  TestTube,
  Power,
  Trash2,
  MoreHorizontal,
} from "lucide-vue-next";
import { useRoute } from "vue-router";

import CalendarPluginConfigDialog from "./CalendarPluginConfigDialog.vue";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import PluginService from "@/services/plugin.service";
import type { PluginInfo, CalendarPluginConfig } from "@/types/plugin.types";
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

const availablePlugins = ref<PluginInfo[]>([]);
const configuredPlugins = ref<CalendarPluginConfig[]>([]);

const showAddPluginDialog = ref(false);
const showEditPluginDialog = ref(false);
const editingPlugin = ref<CalendarPluginConfig | null>(null);

const isLoading = ref(false);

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

onMounted(async () => {
  try {
    calendar.value = await CalendarService.getById(
      route.params.orgId as string,
      props.calendarId,
    );
  } catch (error) {
    console.error("Failed to load calendar:", error);
  }
  await loadData();
});

async function loadData() {
  try {
    isLoading.value = true;
    await Promise.all([loadAvailablePlugins(), loadConfiguredPlugins()]);
  } catch (error: any) {
    toast.error("Failed to load plugin data", {
      description: error.message,
    });
  } finally {
    isLoading.value = false;
  }
}

async function loadAvailablePlugins() {
  availablePlugins.value = await PluginService.getAvailableCalendarPlugins(
    props.calendarId,
  );
}

async function loadConfiguredPlugins() {
  configuredPlugins.value = await PluginService.getCalendarPluginConfigs(
    props.calendarId,
  );
}

function editPlugin(config: CalendarPluginConfig) {
  editingPlugin.value = config;
  showEditPluginDialog.value = true;
}

async function testConnection(config: CalendarPluginConfig) {
  try {
    const result = await PluginService.testCalendarPluginConnection(
      props.calendarId,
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
  } catch (error: any) {
    toast.error("Connection test failed", {
      description: error.message,
    });
  }
}

async function togglePlugin(config: CalendarPluginConfig) {
  try {
    if (config.enabled) {
      await PluginService.disableCalendarPlugin(
        props.calendarId,
        config.pluginName,
      );
      toast.success("Plugin disabled successfully");
    } else {
      await PluginService.enableCalendarPlugin(
        props.calendarId,
        config.pluginName,
      );
      toast.success("Plugin enabled successfully");
    }
    await loadConfiguredPlugins();
  } catch (error: any) {
    toast.error(`Failed to ${config.enabled ? "disable" : "enable"} plugin`, {
      description: error.message,
    });
  }
}

async function deletePlugin(config: CalendarPluginConfig) {
  if (
    !confirm(
      `Are you sure you want to remove the ${formatPluginName(config.pluginName)} plugin from this calendar?`,
    )
  ) {
    return;
  }

  try {
    await PluginService.deleteCalendarPluginConfig(
      props.calendarId,
      config.pluginName,
    );
    toast.success("Plugin configuration removed successfully");
    await loadConfiguredPlugins();
  } catch (error: any) {
    toast.error("Failed to remove plugin configuration", {
      description: error.message,
    });
  }
}

function closeDialogs() {
  showAddPluginDialog.value = false;
  showEditPluginDialog.value = false;
  editingPlugin.value = null;
}

async function handlePluginConfigured() {
  closeDialogs();
  await loadData();
}

function formatPluginName(name: string): string {
  return name
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString();
}
</script>
