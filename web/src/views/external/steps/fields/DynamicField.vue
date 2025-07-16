<template>
  <FormField v-slot="slotProps" :type="field.type" :name="field.name">
    <FormItem>
      <FormLabel :for="field.name">{{ field.label }}</FormLabel>
      <FormControl>
        <component
          :is="fieldComponent"
          :slot-props="slotProps"
          :field="field"
        />
      </FormControl>
      <FormMessage />
    </FormItem>
  </FormField>
</template>

<script setup lang="ts">
import { computed, PropType } from "vue";

import TextInput from "@/views/external/steps/fields/types/TextInput.vue";
import TextareaInput from "@/views/external/steps/fields/types/TextareaInput.vue";
import SelectInput from "@/views/external/steps/fields/types/SelectInput.vue";
import CheckboxInput from "@/views/external/steps/fields/types/CheckboxInput.vue";
import RadioInput from "@/views/external/steps/fields/types/RadioInput.vue";
import type { CalendarFormField } from "@/services/calendar.service.ts";
import {
  FormMessage,
  FormField,
  FormLabel,
  FormControl,
  FormItem,
} from "@/components/ui/form";

const props = defineProps({
  field: {
    type: Object as PropType<CalendarFormField>,
    required: true,
  },
});

const fieldComponent = computed(() => {
  const map: Record<string, any> = {
    text: TextInput,
    email: TextInput,
    number: TextInput,
    date: TextInput,
    password: TextInput,
    textarea: TextareaInput,
    select: SelectInput,
    checkbox: CheckboxInput,
    radio: RadioInput,
  };
  return map[props.field.type] || TextInput;
});
</script>
