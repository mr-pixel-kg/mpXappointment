<script setup lang="ts">
import { ref } from "vue";
import PhoneInput from "base-vue-phone-input";
import { ChevronsUpDown } from "lucide-vue-next";
import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@/components/ui/popover";
import {
  Command,
  CommandInput,
  CommandEmpty,
  CommandList,
  CommandGroup,
  CommandItem,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import FlagComponent from "@/components/ui/phone-input/FlagComponent.vue";

interface PhoneInputProps {
  modelValue?: string;
  countryCode?: string;
  placeholder?: string;
  disabled?: boolean;
  class?: string;
}

const props = withDefaults(defineProps<PhoneInputProps>(), {
  modelValue: "",
  placeholder: "Enter phone number",
  disabled: false,
});

const emit = defineEmits<{
  "update:modelValue": [value: string];
  blur: [event: FocusEvent];
  focus: [event: FocusEvent];
}>();

const open = ref(false);
const phoneInputRef = ref<HTMLInputElement | null>(null);

function handleUpdate(value: string) {
  emit("update:modelValue", value);
}

function handleInputUpdate(value: string, updateInputValue: Function) {
  updateInputValue(value);
  emit("update:modelValue", value);
}

function handleBlur(event: FocusEvent) {
  // Delay to check if focus moved to popover
  setTimeout(() => {
    const activeElement = document.activeElement;
    const isPopoverRelated = activeElement?.closest('[data-phone-input-popover]');
    if (!isPopoverRelated && !open.value) {
      emit("blur", event);
    }
  }, 10);
}

function handleFocus(event: FocusEvent) {
  emit("focus", event);
}

function handleCountrySelect(option: any, updateInputValue: Function) {
  updateInputValue(option.iso2);
  open.value = false;
  // Safe focus with null check
  setTimeout(() => {
    phoneInputRef.value?.focus?.();
  }, 50);
}

function focus() {
  phoneInputRef.value?.focus?.();
}

defineExpose({ focus });
</script>

<template>
  <PhoneInput
    :model-value="props.modelValue"
    noUseBrowserLocale
    fetchCountry
    class="flex"
    country-locale="en-EN"
    :ignored-countries="['AC']"
    @update:model-value="handleUpdate">
    <template #selector="{ inputValue, updateInputValue, countries }">
      <Popover v-model:open="open">
        <PopoverTrigger>
          <Button
            type="button"
            variant="outline"
            class="px-3 py-2 h-full flex items-center gap-1 rounded-e-none rounded-s-lg"
            data-phone-input-popover
            tabindex="-1"
            @mousedown.prevent>
            <FlagComponent :country="inputValue" />
            <ChevronsUpDown class="-mr-2 h-4 w-4 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent class="w-[300px] p-0" data-phone-input-popover>
          <Command>
            <CommandInput placeholder="Search country..." data-phone-input-popover />
            <CommandEmpty>No country found.</CommandEmpty>
            <CommandList>
              <CommandGroup>
                <CommandItem
                  v-for="option in countries"
                  :key="option.iso2"
                  :value="option.name"
                  class="gap-2"
                  data-phone-input-popover
                  @select="() => handleCountrySelect(option, updateInputValue)">
                  <FlagComponent :country="option?.iso2" />
                  <span class="flex-1 text-sm">{{ option.name }}</span>
                  <span class="text-foreground/50 text-sm">{{ option.dialCode }}</span>
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </template>

    <template #input="{ inputValue, updateInputValue, placeholder }">
      <Input
        ref="phoneInputRef"
        :class="cn('rounded-e-lg rounded-s-none', props.class)"
        type="tel"
        name="phone"
        inputmode="tel"
        autocomplete="tel"
        :model-value="inputValue"
        :placeholder="props.placeholder || placeholder"
        :disabled="props.disabled"
        @input="(event: Event) => handleInputUpdate((event.target as HTMLInputElement).value, updateInputValue)"
        @blur="handleBlur"
        @focus="handleFocus" />
    </template>
  </PhoneInput>
</template>