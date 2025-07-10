<template>
  <Card class="p-0">
    <CardContent class="p-4">
      <div
        class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div class="flex w-full md:w-auto flex-row items-center gap-2">
          <Button
            class="flex-2"
            variant="outline"
            size="sm"
            @click="emit('navigate', 'prev')"
          >
            <ChevronLeft class="w-4 h-4 mr-1" />
            <span class="hidden sm:block">Previous</span>
          </Button>
          <Button
            class="flex-1"
            variant="outline"
            size="sm"
            @click="emit('navigate', 'today')"
          >
            Today
          </Button>
          <Button
            class="flex-2"
            variant="outline"
            size="sm"
            @click="emit('navigate', 'next')"
          >
            <span class="hidden sm:block">Next</span>

            <ChevronRight class="w-4 h-4 ml-1" />
          </Button>
        </div>

        <h2
          class="text-lg sm:text-xl font-semibold text-gray-800 text-center sm:text-left"
        >
          {{ currentTitle }}
        </h2>

        <div
          class="flex overflow-x-auto sm:overflow-visible items-center gap-1 bg-gray-100 rounded-lg p-1 scrollbar-hide"
        >
          <Button
            v-for="view in viewOptions"
            :key="view.value"
            :variant="currentView === view.value ? 'default' : 'ghost'"
            size="sm"
            class="flex items-center gap-1 px-3 py-1 whitespace-nowrap"
            @click="emit('changeView', view.value)"
          >
            <component :is="view.icon" class="w-4 h-4" />
            {{ view.label }}
          </Button>
        </div>
      </div>
    </CardContent>
  </Card>
</template>

<script setup lang="ts">
import {
  ChevronLeft,
  ChevronRight,
  CalendarRange,
  Calendar,
  CalendarDays,
  CalendarIcon,
} from "lucide-vue-next";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

defineProps<{
  currentTitle: string;
  currentView: string;
}>();

const emit = defineEmits<{
  (e: "navigate", direction: "prev" | "next" | "today"): void;
  (e: "changeView", view: string): void;
}>();

const viewOptions = [
  { value: "multiMonthYear", label: "Year", icon: CalendarRange },
  { value: "dayGridMonth", label: "Month", icon: Calendar },
  { value: "timeGridWeek", label: "Week", icon: CalendarDays },
  { value: "timeGridDay", label: "Day", icon: CalendarIcon },
];
</script>
