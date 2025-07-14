<template>
  <div
    class="flex flex-wrap gap-4 p-4 border rounded-lg items-center justify-between"
  >
    <div class="flex-1 min-w-[200px]">
      <input
        v-model="localFilters.search"
        type="text"
        placeholder="Search notifications..."
        class="w-full px-3 py-2 text-sm border rounded-md focus:outline-none focus:ring"
      />
    </div>

    <div class="flex items-center space-x-2">
      <Switch v-model="localFilters.unreadOnly" />
      <Label class="text-sm">Unread only</Label>
    </div>

    <Select v-model="localFilters.type">
      <SelectTrigger class="w-[140px]">
        <SelectValue placeholder="All types" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem :value="null">All types</SelectItem>
        <SelectItem value="general">General</SelectItem>
        <SelectItem value="invite">Invite</SelectItem>
        <SelectItem value="alert">Alert</SelectItem>
        <SelectItem value="system">System</SelectItem>
        <SelectItem value="organization">Organization</SelectItem>
        <SelectItem value="user">User</SelectItem>
      </SelectContent>
    </Select>

    <Select v-model="localFilters.priority">
      <SelectTrigger class="w-[140px]">
        <SelectValue placeholder="All priorities" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem :value="null">All priorities</SelectItem>
        <SelectItem value="low">Low</SelectItem>
        <SelectItem value="normal">Normal</SelectItem>
        <SelectItem value="high">High</SelectItem>
        <SelectItem value="urgent">Urgent</SelectItem>
      </SelectContent>
    </Select>

    <Select v-model="localFilters.limit">
      <SelectTrigger class="w-[100px]">
        <SelectValue placeholder="Per page" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem :value="null">Per page</SelectItem>
        <SelectItem value="5">5</SelectItem>
        <SelectItem value="10">10</SelectItem>
        <SelectItem value="25">25</SelectItem>
        <SelectItem value="50">50</SelectItem>
      </SelectContent>
    </Select>

    <Button variant="outline" size="sm" @click="resetFilters">
      <RotateCcw class="h-4 w-4 mr-2" />
      Reset
    </Button>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import { RotateCcw } from "lucide-vue-next";

import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectContent,
} from "@/components/ui/select";
import type { PaginationOptions } from "@/services/notification.service";

const props = defineProps<{
  modelValue: PaginationOptions;
}>();

const emit = defineEmits<{
  (e: "update:modelValue", value: PaginationOptions): void;
  (e: "filter-change"): void;
}>();

const localFilters = ref<PaginationOptions>({ ...props.modelValue });

watch(
  () => localFilters.value,
  (newFilters) => {
    emit("update:modelValue", newFilters);
    emit("filter-change");
  },
  { deep: true },
);

function resetFilters() {
  localFilters.value = {
    page: 1,
    limit: undefined,
    unreadOnly: false,
    type: undefined,
    priority: undefined,
    search: undefined,
  };
}
</script>
