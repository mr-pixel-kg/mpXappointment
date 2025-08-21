<script setup lang="ts">
import { Layers, Zap, Hash, FileText } from "lucide-vue-next";

defineProps<{
  totalSteps: number;
  totalFields: number;
  dynamicSteps: number;
  templateSteps: number;
}>();
</script>

<template>
  <div class="form-stats-header">
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div
        class="flex items-center gap-3 p-4 bg-white border border-gray-200 rounded-lg"
      >
        <div
          class="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center"
        >
          <FileText class="w-5 h-5 text-blue-600" />
        </div>
        <div>
          <p class="text-2xl font-bold text-gray-900">{{ totalSteps }}</p>
          <p class="text-sm text-gray-600">Total Steps</p>
        </div>
      </div>

      <div
        class="flex items-center gap-3 p-4 bg-white border border-gray-200 rounded-lg"
      >
        <div
          class="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center"
        >
          <Hash class="w-5 h-5 text-green-600" />
        </div>
        <div>
          <p class="text-2xl font-bold text-gray-900">{{ totalFields }}</p>
          <p class="text-sm text-gray-600">Total Fields</p>
        </div>
      </div>

      <div
        class="flex items-center gap-3 p-4 bg-white border border-gray-200 rounded-lg"
      >
        <div
          class="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center"
        >
          <Layers class="w-5 h-5 text-purple-600" />
        </div>
        <div>
          <p class="text-2xl font-bold text-gray-900">{{ dynamicSteps }}</p>
          <p class="text-sm text-gray-600">Dynamic Steps</p>
        </div>
      </div>

      <div
        class="flex items-center gap-3 p-4 bg-white border border-gray-200 rounded-lg"
      >
        <div
          class="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center"
        >
          <Zap class="w-5 h-5 text-orange-600" />
        </div>
        <div>
          <p class="text-2xl font-bold text-gray-900">{{ templateSteps }}</p>
          <p class="text-sm text-gray-600">Template Steps</p>
        </div>
      </div>
    </div>
  </div>
</template>
