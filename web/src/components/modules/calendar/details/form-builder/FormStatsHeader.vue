<template>
  <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
    <Card class="p-4">
      <div class="flex items-center">
        <div class="p-2 bg-blue-100 rounded-lg">
          <Layers class="w-5 h-5 text-blue-600" />
        </div>
        <div class="ml-3">
          <p class="text-sm text-gray-600">Total Steps</p>
          <p class="text-xl font-semibold">{{ totalSteps }}</p>
        </div>
      </div>
    </Card>

    <Card class="p-4">
      <div class="flex items-center">
        <div class="p-2 bg-green-100 rounded-lg">
          <Settings class="w-5 h-5 text-green-600" />
        </div>
        <div class="ml-3">
          <p class="text-sm text-gray-600">Total Fields</p>
          <p class="text-xl font-semibold">{{ totalFields }}</p>
        </div>
      </div>
    </Card>

    <Card class="p-4">
      <div class="flex items-center">
        <div class="p-2 bg-purple-100 rounded-lg">
          <Zap class="w-5 h-5 text-purple-600" />
        </div>
        <div class="ml-3">
          <p class="text-sm text-gray-600">Common Steps</p>
          <p class="text-xl font-semibold">{{ commonSteps }}</p>
        </div>
      </div>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { Layers, Settings, Zap } from "lucide-vue-next";

import { Card } from "@/components/ui/card";

defineProps<{
  totalSteps: number;
  totalFields: number;
  commonSteps: number;
}>();
</script>
