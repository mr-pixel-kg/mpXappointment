<script setup lang="ts">
import { PropType } from "vue";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  <Select v-bind="slotProps.componentField">
    <SelectTrigger>
      <SelectValue placeholder="Select an option" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem
        v-for="option in field.settings.options"
        :key="option.value"
        :value="option.value"
      >
        {{ option.label }}
      </SelectItem>
    </SelectContent>
  </Select>
</template>
