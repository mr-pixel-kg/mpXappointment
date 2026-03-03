<script setup lang="ts">
import type { FormField } from '#imports';

defineProps<{
  field: FormField;
}>();
</script>

<template>
  <div class="py-2">
    <p class="text-muted-foreground text-sm">
      {{ field.content || field.description || field.label }}
    </p>
  </div>
</template>
