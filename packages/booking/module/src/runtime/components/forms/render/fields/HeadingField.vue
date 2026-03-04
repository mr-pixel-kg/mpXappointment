<script setup lang="ts">
import type { FormField } from '#imports';

defineProps<{
  field: FormField;
}>();
</script>

<template>
  <div class="py-2">
    <h3 class="text-lg font-semibold">
      {{ field.content || field.label }}
    </h3>
    <p v-if="field.description" class="text-muted-foreground mt-1 text-sm">
      {{ field.description }}
    </p>
  </div>
</template>
