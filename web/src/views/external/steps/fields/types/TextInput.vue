<template>
  <Input :type="field.type" v-bind="slotProps.componentField" />
</template>

<script setup lang="ts">
import { PropType } from "vue";

import { Input } from "@/components/ui/input";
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
