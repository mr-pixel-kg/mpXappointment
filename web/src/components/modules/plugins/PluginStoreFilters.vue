<template>
  <div>
    <div class="relative mb-4">
      <Search
        class="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none"
      />
      <Input
        v-model="searchQuery"
        placeholder="Search plugins by name, author, or tags..."
        class="pl-10 pr-10"
      />
      <button
        v-if="searchQuery"
        class="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
        @click="searchQuery = ''"
      >
        <X class="h-4 w-4" />
      </button>
    </div>
    <div class="flex flex-wrap items-center gap-3 min-h-[40px]">
      <div class="flex items-center gap-2">
        <Label class="text-sm font-medium shrink-0">Status:</Label>
        <div class="flex flex-wrap gap-1">
          <Button
            v-for="status in statusOptions"
            :key="status.value"
            :variant="selectedStatus === status.value ? 'default' : 'outline'"
            size="sm"
            @click="selectedStatus = status.value"
          >
            {{ status.label }}
            <Badge
              v-if="status.count !== undefined"
              :variant="
                selectedStatus === status.value ? 'secondary' : 'outline'
              "
              class="ml-2"
            >
              {{ status.count }}
            </Badge>
          </Button>
        </div>
      </div>

      <Separator orientation="vertical" class="h-6 hidden sm:block" />
      <div class="flex items-center gap-2">
        <Label class="text-sm font-medium shrink-0">Category:</Label>
        <Select v-model="selectedCategory">
          <SelectTrigger class="w-[180px]">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">
              All Categories
              <span class="ml-2 text-muted-foreground"
                >({{ categoryCounts.all }})</span
              >
            </SelectItem>
            <SelectSeparator />
            <SelectItem
              v-for="category in categoryOptions"
              :key="category.value"
              :value="category.value"
            >
              <div class="flex items-center gap-2">
                <component
                  :is="category.icon"
                  v-if="category.icon"
                  class="h-3.5 w-3.5 flex-shrink-0"
                />
                <span class="truncate">{{ category.label }}</span>
                <span class="ml-auto text-muted-foreground shrink-0"
                  >({{
                    categoryCounts[category.value as PluginCategory] || 0
                  }})</span
                >
              </div>
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Separator orientation="vertical" class="h-6 hidden sm:block" />
      <div class="flex items-center gap-2">
        <Label class="text-sm font-medium shrink-0">Sort by:</Label>
        <Select v-model="sortBy">
          <SelectTrigger class="w-[140px]">
            <SelectValue placeholder="Name" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="name">
              <div class="flex items-center gap-2">
                <SortAsc class="h-3.5 w-3.5 flex-shrink-0" />
                Name
              </div>
            </SelectItem>
            <SelectItem value="recent">
              <div class="flex items-center gap-2">
                <Clock class="h-3.5 w-3.5 flex-shrink-0" />
                Recently Added
              </div>
            </SelectItem>
            <SelectItem value="popular">
              <div class="flex items-center gap-2">
                <TrendingUp class="h-3.5 w-3.5 flex-shrink-0" />
                Popular
              </div>
            </SelectItem>
            <SelectItem value="author">
              <div class="flex items-center gap-2">
                <User class="h-3.5 w-3.5 flex-shrink-0" />
                Author
              </div>
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Button
        v-if="hasActiveFilters"
        variant="ghost"
        size="sm"
        class="ml-auto"
        @click="resetFilters"
      >
        <RotateCcw class="h-4 w-4 mr-2" />
        Reset Filters
      </Button>
    </div>
    <div v-if="hasActiveFilters" class="pt-3">
      <div class="flex flex-wrap gap-2">
        <Badge v-if="searchQuery" variant="secondary" class="gap-1.5 pr-1">
          <span>Search: "{{ searchQuery }}"</span>
          <button
            class="ml-1 hover:bg-secondary-foreground/10 rounded-sm p-0.5 transition-colors"
            type="button"
            @click.stop="searchQuery = ''"
          >
            <X class="h-3 w-3" />
          </button>
        </Badge>
        <Badge
          v-if="selectedCategory !== 'all'"
          variant="secondary"
          class="gap-1.5 pr-1"
        >
          <span>Category: {{ getCategoryLabel(selectedCategory) }}</span>
          <button
            class="ml-1 hover:bg-secondary-foreground/10 rounded-sm p-0.5 transition-colors"
            type="button"
            @click.stop="selectedCategory = 'all'"
          >
            <X class="h-3 w-3" />
          </button>
        </Badge>
        <Badge
          v-if="sortBy !== 'name'"
          variant="secondary"
          class="gap-1.5 pr-1"
        >
          <span>Sort: {{ getSortLabel(sortBy) }}</span>
          <button
            class="ml-1 hover:bg-secondary-foreground/10 rounded-sm p-0.5 transition-colors"
            type="button"
            @click.stop="sortBy = 'name'"
          >
            <X class="h-3 w-3" />
          </button>
        </Badge>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import {
  Search,
  X,
  Clock,
  User,
  SortAsc,
  TrendingUp,
  RotateCcw,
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
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  PluginStatus,
  PluginSortBy,
} from "@/composables/UsePluginFilters.ts";
import type { PluginCategory } from "./PluginCategoryBadge.vue";

interface Props {
  searchQuery: string;
  selectedCategory: PluginCategory | "all";
  selectedStatus: PluginStatus;
  sortBy: PluginSortBy;
  hasActiveFilters: boolean;
  categoryCounts: Record<PluginCategory | "all", number>;
  statusCounts?: {
    all: number;
    installed: number;
    available: number;
  };
}

const props = defineProps<Props>();

const emit = defineEmits<{
  "update:searchQuery": [value: string];
  "update:selectedCategory": [value: PluginCategory | "all"];
  "update:selectedStatus": [value: PluginStatus];
  "update:sortBy": [value: PluginSortBy];
  resetFilters: [];
}>();

const searchQuery = computed({
  get: () => props.searchQuery,
  set: (value) => emit("update:searchQuery", value),
});

const selectedCategory = computed({
  get: () => props.selectedCategory,
  set: (value) =>
    emit("update:selectedCategory", value as PluginCategory | "all"),
});

const selectedStatus = computed({
  get: () => props.selectedStatus,
  set: (value) => emit("update:selectedStatus", value as PluginStatus),
});

const sortBy = computed({
  get: () => props.sortBy,
  set: (value) => emit("update:sortBy", value as PluginSortBy),
});

const statusOptions = computed(() => [
  {
    label: "All",
    value: "all" as PluginStatus,
    count: props.statusCounts?.all,
  },
  {
    label: "Installed",
    value: "installed" as PluginStatus,
    count: props.statusCounts?.installed,
  },
  {
    label: "Available",
    value: "available" as PluginStatus,
    count: props.statusCounts?.available,
  },
]);

const categoryOptions: Array<{
  label: string;
  value: PluginCategory;
  icon: LucideIcon | null;
}> = [
  { label: "Automation", value: "automation", icon: Workflow },
  { label: "Calendar Sync", value: "calendar-sync", icon: Calendar },
  { label: "Notifications", value: "notifications", icon: Bell },
  { label: "Integration", value: "integration", icon: Link2 },
  { label: "Productivity", value: "productivity", icon: Zap },
  { label: "Storage", value: "storage", icon: Database },
  { label: "Communication", value: "communication", icon: Mail },
  { label: "Video", value: "video", icon: Video },
  { label: "Documents", value: "documents", icon: FileText },
];

function getCategoryLabel(category: PluginCategory | "all"): string {
  if (category === "all") return "All";
  const option = categoryOptions.find((opt) => opt.value === category);
  return option?.label || category;
}

function getSortLabel(sort: PluginSortBy): string {
  const labels: Record<PluginSortBy, string> = {
    name: "Name",
    recent: "Recently Added",
    popular: "Popular",
    author: "Author",
  };
  return labels[sort];
}

function resetFilters() {
  emit("resetFilters");
}
</script>
