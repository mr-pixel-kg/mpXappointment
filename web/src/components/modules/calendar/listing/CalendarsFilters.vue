<script setup lang="ts">
import { computed } from "vue";
import { Filter } from "lucide-vue-next";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Props {
  searchQuery: string;
  ownershipFilter: string;
  activeFilter: string;
  visibilityFilter: string;
}

const props = defineProps<Props>();
const emit = defineEmits<{
  "update:searchQuery": [value: string];
  "update:ownershipFilter": [value: string];
  "update:activeFilter": [value: string];
  "update:visibilityFilter": [value: string];
  clearFilters: [];
}>();

const hasActiveFilters = computed(
  () =>
    props.searchQuery ||
    props.ownershipFilter !== "all" ||
    props.activeFilter !== "all" ||
    props.visibilityFilter !== "all",
);
</script>

<template>
  <section class="mb-6 space-y-4">
    <div class="flex gap-4">
      <Input
        :model-value="searchQuery"
        type="text"
        placeholder="Search calendars by name, creator, or organization..."
        class="flex-1"
        @update:model-value="(val) => emit('update:searchQuery', val as string)"
      />
      <Button
        v-if="hasActiveFilters"
        variant="outline"
        class="flex items-center gap-2"
        @click="emit('clearFilters')"
      >
        <Filter class="h-4 w-4" />
        Clear Filters
      </Button>
    </div>

    <div class="flex gap-4 flex-wrap">
      <div class="flex items-center gap-2">
        <Select
          :model-value="ownershipFilter"
          @update:model-value="
            (val) => emit('update:ownershipFilter', val as string)
          "
        >
          <SelectTrigger class="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Calendars</SelectItem>
            <SelectItem value="mine">My Calendars</SelectItem>
            <SelectItem value="shared">Shared with Me</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div class="flex items-center gap-2">
        <Select
          :model-value="activeFilter"
          class="max-w-xs"
          @update:model-value="
            (val) => emit('update:activeFilter', val as string)
          "
        >
          <SelectTrigger>
            <SelectValue placeholder="Filter by active status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div class="flex items-center gap-2">
        <Select
          :model-value="visibilityFilter"
          @update:model-value="
            (val) => emit('update:visibilityFilter', val as string)
          "
        >
          <SelectTrigger class="w-24">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="public">Public</SelectItem>
            <SelectItem value="private">Private</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  </section>
</template>
