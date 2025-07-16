<script setup lang="ts">
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { FormControl, FormItem, FormLabel } from "@/components/ui/form";
import type { CalendarFormField } from "@/services/calendar.service.ts";

defineProps<{
  slotProps: {
    componentField: Record<string, any>;
  };
  field: CalendarFormField;
}>();
</script>

<template>
  <RadioGroup class="flex flex-col space-y-2" v-bind="slotProps.componentField">
    <FormItem
      v-for="option in field.settings.options"
      :key="option.value"
      class="flex items-center gap-3"
    >
      <FormControl>
        <RadioGroupItem :id="`radio-${option.value}`" :value="option.value" />
      </FormControl>
      <FormLabel
        class="font-normal cursor-pointer"
        :for="`radio-${option.value}`"
      >
        {{ option.label }}
      </FormLabel>
    </FormItem>
  </RadioGroup>
</template>
