<template>
  <Badge :variant="config.variant" :class="config.colorClass">
    <component :is="config.icon" v-if="config.icon" class="h-3 w-3 mr-1" />
    {{ config.label }}
  </Badge>
</template>

<script setup lang="ts">
import { computed } from "vue";
import {
  Workflow,
  Calendar,
  Bell,
  Link2,
  Zap,
  Database,
  Mail,
  Video,
  FileText,
  type LucideIcon,
} from "lucide-vue-next";
import { Badge } from "@/components/ui/badge";

export type PluginCategory =
  | "automation"
  | "calendar-sync"
  | "notifications"
  | "integration"
  | "productivity"
  | "storage"
  | "communication"
  | "video"
  | "documents"
  | "other";

interface Props {
  category: PluginCategory;
}

const props = defineProps<Props>();

const categoryConfig: Record<
  PluginCategory,
  {
    label: string;
    variant: "default" | "secondary" | "outline" | "destructive";
    icon: LucideIcon | null;
    colorClass: string;
  }
> = {
  automation: {
    label: "Automation",
    variant: "outline",
    icon: Workflow,
    colorClass: "border-purple-500/50 text-purple-700 dark:text-purple-400",
  },
  "calendar-sync": {
    label: "Calendar Sync",
    variant: "outline",
    icon: Calendar,
    colorClass: "border-blue-500/50 text-blue-700 dark:text-blue-400",
  },
  notifications: {
    label: "Notifications",
    variant: "outline",
    icon: Bell,
    colorClass: "border-orange-500/50 text-orange-700 dark:text-orange-400",
  },
  integration: {
    label: "Integration",
    variant: "outline",
    icon: Link2,
    colorClass: "border-green-500/50 text-green-700 dark:text-green-400",
  },
  productivity: {
    label: "Productivity",
    variant: "outline",
    icon: Zap,
    colorClass: "border-yellow-500/50 text-yellow-700 dark:text-yellow-400",
  },
  storage: {
    label: "Storage",
    variant: "outline",
    icon: Database,
    colorClass: "border-indigo-500/50 text-indigo-700 dark:text-indigo-400",
  },
  communication: {
    label: "Communication",
    variant: "outline",
    icon: Mail,
    colorClass: "border-pink-500/50 text-pink-700 dark:text-pink-400",
  },
  video: {
    label: "Video",
    variant: "outline",
    icon: Video,
    colorClass: "border-red-500/50 text-red-700 dark:text-red-400",
  },
  documents: {
    label: "Documents",
    variant: "outline",
    icon: FileText,
    colorClass: "border-teal-500/50 text-teal-700 dark:text-teal-400",
  },
  other: {
    label: "Other",
    variant: "secondary",
    icon: null,
    colorClass: "",
  },
};

const config = computed(
  () => categoryConfig[props.category] || categoryConfig.other,
);
</script>
