<template>
  <Card
    :class="[
      'group relative overflow-hidden',
      isInstalled ? 'border-primary/30' : 'border-border',
      disabled && 'opacity-60',
    ]"
  >
    <div v-if="statusBadge" class="absolute top-3 right-3 z-10">
      <Badge :variant="statusBadge.variant" :class="statusBadge.class">{{
        statusBadge.label
      }}</Badge>
    </div>
    <div
      v-if="plugin.tags?.includes('beta')"
      class="absolute top-3 left-3 z-10"
    >
      <Badge
        variant="outline"
        class="bg-yellow-500/10 border-yellow-500/50 text-yellow-700 dark:text-yellow-400"
        >Beta</Badge
      >
    </div>

    <CardHeader class="pb-3">
      <div class="flex items-start gap-3">
        <div
          v-if="plugin.logoUrl"
          class="flex-shrink-0 w-16 h-16 rounded-xl flex items-center justify-center bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 overflow-hidden"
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
            'flex-shrink-0 w-16 h-16 rounded-xl flex items-center justify-center bg-gradient-to-br',
            iconGradient,
          ]"
        >
          <component
            :is="categoryIcon"
            v-if="categoryIcon"
            class="h-8 w-8 text-white"
          />
          <Puzzle v-else class="h-8 w-8 text-white" />
        </div>
        <div class="flex-1 min-w-0">
          <CardTitle class="text-lg leading-tight truncate mb-1">{{
            plugin.name
          }}</CardTitle>
          <div
            class="flex items-center gap-2 text-xs text-muted-foreground mb-2"
          >
            <span class="flex items-center gap-1">
              <User class="h-3 w-3 flex-shrink-0" />
              <span class="truncate">{{ plugin.author }}</span>
            </span>
            <span class="text-muted-foreground/50">•</span>
            <Badge variant="secondary" class="text-xs px-1.5 py-0 shrink-0"
              >v{{ plugin.version }}</Badge
            >
          </div>
          <div v-if="displayTags.length > 0" class="flex flex-wrap gap-1.5">
            <PluginCategoryBadge :category="primaryCategory" />
            <Badge
              v-for="tag in displayTags.slice(0, 2)"
              :key="tag"
              variant="outline"
              class="text-xs px-2 py-0"
              >{{ tag }}</Badge
            >
            <Badge
              v-if="remainingTagsCount > 0"
              variant="outline"
              class="text-xs px-2 py-0"
              >+{{ remainingTagsCount }}</Badge
            >
          </div>
        </div>
      </div>
    </CardHeader>

    <CardContent>
      <p class="text-sm text-muted-foreground line-clamp-2 mb-4">
        {{ plugin.description }}
      </p>
      <div class="flex items-center gap-4 text-xs text-muted-foreground mb-4">
        <div
          v-if="activationCount > 0"
          class="flex items-center gap-1"
          title="Active installations"
        >
          <Download class="h-3.5 w-3.5 flex-shrink-0" />
          <span>{{ activationCount }} active</span>
        </div>
        <div
          v-if="isInstalled && activatedDate"
          class="flex items-center gap-1"
          title="Installation date"
        >
          <Clock class="h-3.5 w-3.5 flex-shrink-0" />
          <span>{{ formatDate(activatedDate) }}</span>
        </div>
      </div>
      <div
        v-if="showInheritance && hasOrgConfig"
        class="flex items-center gap-2 text-xs text-blue-600 dark:text-blue-400 mb-4 p-2 bg-blue-50 dark:bg-blue-950/30 rounded-md"
      >
        <Layers class="h-3.5 w-3.5 flex-shrink-0" />
        <span>Inherits base configuration</span>
      </div>
      <div class="flex gap-2">
        <Button
          :variant="primaryButtonVariant"
          class="flex-1"
          size="sm"
          :disabled="disabled"
          @click.stop="handlePrimaryAction"
        >
          <component :is="primaryButtonIcon" class="h-4 w-4 mr-1.5" />
          {{ primaryButtonText }}
        </Button>
        <Button
          variant="outline"
          size="sm"
          class="px-2 shrink-0"
          title="View Details"
          @click.stop="$emit('view-details')"
        >
          <Info class="h-4 w-4" />
        </Button>
        <DropdownMenu v-if="showActions">
          <DropdownMenuTrigger as-child>
            <Button
              variant="outline"
              size="sm"
              class="px-2 shrink-0"
              :disabled="disabled"
            >
              <MoreHorizontal class="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem @click.stop="$emit('configure')">
              <Settings class="h-4 w-4 mr-2" />
              Configure
            </DropdownMenuItem>
            <DropdownMenuItem @click.stop="$emit('check-health')">
              <Activity class="h-4 w-4 mr-2" />
              Check Health
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              class="text-red-600"
              @click.stop="$emit('uninstall')"
            >
              <Trash2 class="h-4 w-4 mr-2" />
              Uninstall
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </CardContent>
  </Card>
</template>

<script setup lang="ts">
import { computed } from "vue";
import {
  Puzzle,
  User,
  Download,
  Clock,
  Plus,
  Settings,
  Power,
  MoreHorizontal,
  Info,
  Activity,
  Trash2,
  Layers,
  type LucideIcon,
} from "lucide-vue-next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import PluginCategoryBadge from "./PluginCategoryBadge.vue";
import type { PluginDto } from "@/services/plugin.service";
import { usePluginFilters } from "@/composables/UsePluginFilters.ts";
import type { PluginCategory } from "./PluginCategoryBadge.vue";
import { getApiBaseUrl } from "@/services/client";

interface Props {
  plugin: PluginDto;
  scope?: "organization" | "calendar";
  calendarId?: string;
  disabled?: boolean;
  showInheritance?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  scope: "organization",
  disabled: false,
  showInheritance: false,
});

const emit = defineEmits<{
  click: [];
  install: [];
  configure: [];
  activate: [];
  deactivate: [];
  uninstall: [];
  "view-details": [];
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
  const iconMap: Record<PluginCategory, string | null> = {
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
  return iconMap[primaryCategory.value];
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

const displayTags = computed(() => {
  return (
    props.plugin.tags?.filter(
      (tag) =>
        tag.toLowerCase() !== "beta" &&
        tag.toLowerCase() !== primaryCategory.value.toLowerCase(),
    ) || []
  );
});

const remainingTagsCount = computed(() =>
  Math.max(0, displayTags.value.length - 2),
);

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

const statusBadge = computed(() => {
  if (isActive.value) {
    return {
      label: "Active",
      variant: "default" as const,
      class: "bg-green-500 text-white",
    };
  }
  if (isInstalled.value) {
    return {
      label: "Installed",
      variant: "secondary" as const,
      class: "",
    };
  }
  return null;
});

const primaryButtonVariant = computed(() =>
  isActive.value ? "outline" : "default",
);

const primaryButtonIcon = computed<LucideIcon>(() => {
  if (isActive.value) return Settings;
  if (isInstalled.value) return Power;
  return Plus;
});

const primaryButtonText = computed(() => {
  if (isActive.value) return "Configure";
  if (isInstalled.value) return "Activate";
  return "Install";
});

const showActions = computed(() => isInstalled.value);

function handlePrimaryAction() {
  if (isActive.value) {
    emit("configure");
  } else if (isInstalled.value) {
    emit("activate");
  } else {
    emit("install");
  }
}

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
</script>
