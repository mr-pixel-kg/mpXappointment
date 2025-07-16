<script setup lang="ts">
import { PropType } from "vue";

import { Textarea } from "@/components/ui/textarea";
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
  <Textarea v-bind="slotProps.componentField" />
</template>
