<template>
  <Dialog :open="open" @update:open="$emit('close')">
    <DialogContent class="!max-w-5xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <div class="flex items-start gap-4 mb-2">
          <div
            v-if="plugin.logoUrl"
            class="flex-shrink-0 w-20 h-20 rounded-xl flex items-center justify-center bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-3"
          >
            <img
              :src="apiBaseUrl + plugin.logoUrl"
              :alt="plugin.name + ' logo'"
              class="w-full h-full object-contain"
            />
          </div>
          <div
            v-else
            :class="[
              'flex-shrink-0 w-20 h-20 rounded-xl flex items-center justify-center bg-gradient-to-br',
              iconGradient,
            ]"
          >
            <component
              :is="categoryIcon"
              v-if="categoryIcon"
              class="h-10 w-10 text-white"
            />
            <Puzzle v-else class="h-10 w-10 text-white" />
          </div>
          <div class="flex-1 min-w-0">
            <DialogTitle class="text-2xl mb-2 truncate">{{
              plugin.name
            }}</DialogTitle>
            <div class="flex items-center gap-2 flex-wrap">
              <div
                class="flex items-center gap-1 text-sm text-muted-foreground"
              >
                <User class="h-4 w-4 flex-shrink-0" />
                <span class="truncate">{{ plugin.author }}</span>
              </div>
              <Badge variant="secondary" class="shrink-0"
                >v{{ plugin.version }}</Badge
              >
              <Badge
                v-if="isActive"
                variant="default"
                class="bg-green-500 text-white shrink-0"
              >
                <Check class="h-3 w-3 mr-1" />
                Active
              </Badge>
              <Badge
                v-else-if="isInstalled"
                variant="secondary"
                class="shrink-0"
              >
                <Download class="h-3 w-3 mr-1" />
                Installed
              </Badge>
              <Badge
                v-if="plugin.tags?.includes('beta')"
                variant="outline"
                class="bg-yellow-500/10 border-yellow-500/50 text-yellow-700 dark:text-yellow-400 shrink-0"
              >
                Beta
              </Badge>
            </div>
          </div>
        </div>
        <DialogDescription class="text-base">
          {{ plugin.description }}
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-6 py-4">
        <div class="p-4 bg-muted/30 rounded-lg">
          <h3 class="text-sm font-semibold mb-3 flex items-center gap-2">
            <Tag class="h-4 w-4" />
            Categories & Tags
          </h3>
          <div class="flex flex-wrap gap-2">
            <PluginCategoryBadge :category="primaryCategory" />
            <Badge
              v-for="tag in allTags"
              :key="tag"
              variant="outline"
              class="text-xs"
            >
              {{ tag }}
            </Badge>
          </div>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Card>
            <CardContent class="p-4 text-center">
              <div class="text-2xl font-bold text-primary">
                {{ activationCount }}
              </div>
              <div class="text-xs text-muted-foreground mt-1">
                Active Installations
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent class="p-4 text-center">
              <div class="text-2xl font-bold">v{{ plugin.version }}</div>
              <div class="text-xs text-muted-foreground mt-1">Version</div>
            </CardContent>
          </Card>
          <Card v-if="activatedDate">
            <CardContent class="p-4 text-center">
              <div class="text-base font-semibold">
                {{ formatDate(activatedDate) }}
              </div>
              <div class="text-xs text-muted-foreground mt-1">Installed</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent class="p-4 text-center">
              <div class="text-base font-semibold truncate">
                {{ plugin.author }}
              </div>
              <div class="text-xs text-muted-foreground mt-1">Author</div>
            </CardContent>
          </Card>
        </div>

        <Alert
          v-if="showInheritance && hasOrgConfig"
          class="bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800"
        >
          <Layers
            class="h-4 w-4 text-blue-600 dark:text-blue-400 flex-shrink-0"
          />
          <AlertTitle class="text-blue-900 dark:text-blue-100"
            >Organization Configuration</AlertTitle
          >
          <AlertDescription class="text-blue-800 dark:text-blue-200">
            This plugin inherits base configuration from the organization level.
            Calendar-specific settings can override organization defaults.
          </AlertDescription>
        </Alert>
        <div v-if="plugin.activations.length > 0">
          <h3 class="text-sm font-semibold mb-3 flex items-center gap-2">
            <Activity class="h-4 w-4 flex-shrink-0" />
            Active Scopes
          </h3>
          <div class="space-y-2">
            <Card v-for="activation in plugin.activations" :key="activation.id">
              <CardContent class="p-3 flex items-center justify-between gap-3">
                <div class="flex items-center gap-3 min-w-0 flex-1">
                  <div
                    :class="[
                      'w-2 h-2 rounded-full flex-shrink-0',
                      activation.enabled ? 'bg-green-500' : 'bg-gray-400',
                    ]"
                  />
                  <div class="min-w-0">
                    <div class="text-sm font-medium capitalize truncate">
                      {{ activation.scope }}
                      <span
                        v-if="activation.calendarId"
                        class="text-muted-foreground font-normal"
                        >• Calendar Specific</span
                      >
                    </div>
                    <div class="text-xs text-muted-foreground">
                      Activated {{ formatDate(activation.activatedAt) }}
                    </div>
                  </div>
                </div>
                <Badge
                  :variant="activation.enabled ? 'default' : 'secondary'"
                  class="shrink-0"
                >
                  {{ activation.enabled ? "Enabled" : "Disabled" }}
                </Badge>
              </CardContent>
            </Card>
          </div>
        </div>

        <div>
          <h3 class="text-sm font-semibold mb-3 flex items-center gap-2">
            <Sparkles class="h-4 w-4 flex-shrink-0" />
            Key Features
          </h3>
          <ul
            v-if="plugin.features && plugin.features.length > 0"
            class="space-y-2 text-sm"
          >
            <li
              v-for="(feature, index) in plugin.features"
              :key="index"
              class="flex items-start gap-2"
            >
              <Check class="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
              <span>{{ feature }}</span>
            </li>
          </ul>
          <p v-else class="text-sm text-muted-foreground">
            No specific features documented for this plugin.
          </p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardHeader class="pb-3">
              <CardTitle class="text-sm flex items-center gap-2">
                <Info class="h-4 w-4 flex-shrink-0" />
                Plugin Information
              </CardTitle>
            </CardHeader>
            <CardContent class="space-y-3 text-sm">
              <div class="flex justify-between items-center gap-2">
                <span class="text-muted-foreground shrink-0">Plugin ID</span>
                <div class="flex items-center gap-2 min-w-0">
                  <code
                    class="px-2 py-1 bg-muted rounded text-xs font-mono truncate max-w-[200px]"
                    >{{ plugin.id }}</code
                  >
                  <Button
                    variant="ghost"
                    size="sm"
                    class="h-7 w-7 p-0 shrink-0"
                    title="Copy Plugin ID"
                    @click="copyToClipboard(plugin.id)"
                  >
                    <Copy class="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
              <div class="flex justify-between items-center gap-2">
                <span class="text-muted-foreground">Version:</span>
                <span class="font-medium">{{ plugin.version }}</span>
              </div>
              <div class="flex justify-between items-center gap-2">
                <span class="text-muted-foreground">Author:</span>
                <span class="font-medium truncate">{{ plugin.author }}</span>
              </div>
              <div class="flex justify-between items-center gap-2">
                <span class="text-muted-foreground shrink-0"
                  >Scope Support:</span
                >
                <div class="flex gap-1 shrink-0">
                  <Badge variant="outline" class="text-xs">Organization</Badge>
                  <Badge variant="outline" class="text-xs">Calendar</Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader class="pb-3">
              <CardTitle class="text-sm flex items-center gap-2">
                <Shield class="h-4 w-4 flex-shrink-0" />
                Status & Health
              </CardTitle>
            </CardHeader>
            <CardContent class="space-y-2 text-sm">
              <div class="flex justify-between items-center gap-2">
                <span class="text-muted-foreground">Installation Status:</span>
                <Badge
                  :variant="isInstalled ? 'default' : 'outline'"
                  class="shrink-0"
                >
                  {{ isInstalled ? "Installed" : "Not Installed" }}
                </Badge>
              </div>
              <div class="flex justify-between items-center gap-2">
                <span class="text-muted-foreground">Activation Status:</span>
                <Badge
                  :variant="isActive ? 'default' : 'secondary'"
                  class="shrink-0"
                >
                  {{ isActive ? "Active" : "Inactive" }}
                </Badge>
              </div>
              <Button
                v-if="isInstalled"
                variant="outline"
                size="sm"
                class="w-full mt-2"
                @click="$emit('check-health')"
              >
                <Activity class="h-4 w-4 mr-2" />
                Check Health
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <DialogFooter class="flex flex-col-reverse sm:flex-row gap-2">
        <Button
          variant="outline"
          class="w-full sm:w-auto"
          @click="$emit('close')"
          >Close</Button
        >
        <div class="flex gap-2 w-full sm:w-auto">
          <Button
            v-if="isInstalled"
            variant="outline"
            class="flex-1 sm:flex-initial"
            @click="$emit('configure')"
          >
            <Settings class="h-4 w-4 mr-2" />
            Configure
          </Button>
          <Button
            v-if="!isInstalled"
            class="flex-1 sm:flex-initial"
            @click="$emit('install')"
          >
            <Plus class="h-4 w-4 mr-2" />
            Install Plugin
          </Button>
          <Button
            v-else-if="!isActive"
            class="flex-1 sm:flex-initial"
            @click="$emit('activate')"
          >
            <Power class="h-4 w-4 mr-2" />
            Activate
          </Button>
        </div>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { toast } from "vue-sonner";
import {
  Puzzle,
  User,
  Check,
  Download,
  Activity,
  Layers,
  Sparkles,
  Info,
  Shield,
  Settings,
  Plus,
  Power,
  Tag,
  Copy,
} from "lucide-vue-next";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import PluginCategoryBadge from "./PluginCategoryBadge.vue";
import type { PluginDto } from "@/services/plugin.service";
import { usePluginFilters } from "@/composables/UsePluginFilters.ts";
import type { PluginCategory } from "./PluginCategoryBadge.vue";
import { getApiBaseUrl } from "@/services/client";

interface Props {
  open: boolean;
  plugin: PluginDto;
  scope?: "organization" | "calendar";
  calendarId?: string;
  showInheritance?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  scope: "organization",
  showInheritance: false,
});

defineEmits<{
  close: [];
  install: [];
  configure: [];
  activate: [];
  uninstall: [];
  "check-health": [];
}>();

const { getPluginCategory, isPluginInstalled, isPluginActive } =
  usePluginFilters(
    computed(() => [props.plugin]),
    props.scope,
    props.calendarId,
  );

const apiBaseUrl = getApiBaseUrl();
const isInstalled = computed(() => isPluginInstalled(props.plugin));
const isActive = computed(() => isPluginActive(props.plugin));

const primaryCategory = computed<PluginCategory>(() =>
  getPluginCategory(props.plugin),
);

const categoryIcon = computed(() => {
  // Reuse the same icon mapping from PluginStoreCard
  const iconMap = {
    automation: "Workflow",
    "calendar-sync": "Calendar",
    notifications: "Bell",
    integration: "Link2",
    productivity: "Zap",
    storage: "Database",
    communication: "Mail",
    video: "Video",
    documents: "FileText",
    other: null,
  };
  return iconMap[primaryCategory.value] as any;
});

const iconGradient = computed(() => {
  const gradientMap: Record<PluginCategory, string> = {
    automation: "from-purple-500 to-purple-600",
    "calendar-sync": "from-blue-500 to-blue-600",
    notifications: "from-orange-500 to-orange-600",
    integration: "from-green-500 to-green-600",
    productivity: "from-yellow-500 to-yellow-600",
    storage: "from-indigo-500 to-indigo-600",
    communication: "from-pink-500 to-pink-600",
    video: "from-red-500 to-red-600",
    documents: "from-teal-500 to-teal-600",
    other: "from-gray-500 to-gray-600",
  };
  return gradientMap[primaryCategory.value];
});

const allTags = computed(() => {
  return props.plugin.tags?.filter((tag) => tag.toLowerCase() !== "beta") || [];
});

const activationCount = computed(() => props.plugin.activations.length);

const activatedDate = computed(() => {
  const activation = props.plugin.activations.find((a) =>
    props.scope === "organization"
      ? a.scope === "organization"
      : a.scope === "calendar" && a.calendarId === props.calendarId,
  );
  return activation?.activatedAt;
});

const hasOrgConfig = computed(() =>
  props.plugin.activations.some((a) => a.scope === "organization"),
);

function formatDate(date: Date | string): string {
  const d = new Date(date);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
  return d.toLocaleDateString();
}

async function copyToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard", {
      description: "Plugin ID has been copied",
    });
  } catch {
    toast.error("Failed to copy", {
      description: "Could not copy to clipboard",
    });
  }
}
</script>
