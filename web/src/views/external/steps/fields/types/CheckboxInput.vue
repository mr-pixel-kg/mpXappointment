<script setup lang="ts">
import { PropType } from "vue";

import { Checkbox } from "@/components/ui/checkbox";
import { FormDescription, FormLabel } from "@/components/ui/form";
import type { CalendarFormField } from "@/services/calendar.service.ts";

defineProps({
  slotProps: {
    type: [String, Number, Object, Array, Boolean] as PropType<any>,
    required: true,
  },
  field: {
    type: Object as PropType<CalendarFormField>,
    required: true,
  },
});
</script>

<template>
  <div class="flex items-start space-x-2">
    <Checkbox
      :model-value="slotProps.componentField.value"
      @update:model-value="slotProps.handleChange"
    />

    <div>
      <FormLabel class="text-sm font-medium leading-none">
        {{ field.label }}
      </FormLabel>
      <FormDescription class="text-sm text-muted-foreground mt-1">
        {{ field.description }}
      </FormDescription>
    </div>
  </div>
</template>
