<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { useVModel } from '@vueuse/core'
import { computed } from 'vue'
import { cn } from '@/lib/utils'

interface InputProps {
  defaultValue?: string | number
  modelValue?: string | number
  class?: HTMLAttributes['class']
  type?: HTMLInputElement['type']
  placeholder?: string
  disabled?: boolean
  readonly?: boolean
  required?: boolean
  autocomplete?: string
  'aria-label'?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean | 'true' | 'false'
}

const props = withDefaults(defineProps<InputProps>(), {
  type: 'text',
  disabled: false,
  readonly: false,
  required: false,
})

const emits = defineEmits<{
  'update:modelValue': [payload: string | number]
  blur: [event: FocusEvent]
  focus: [event: FocusEvent]
  input: [event: Event]
}>()

const modelValue = useVModel(props, 'modelValue', emits, {
  passive: true,
  defaultValue: props.defaultValue,
})

const inputClasses = computed(() => cn(
  // Base styles
  'file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground',
  'border-input flex h-10 w-full min-w-0 rounded-lg border bg-background px-3 py-2',
  'text-base transition-colors outline-none',
  // File input styles
  'file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium',
  // Focus states
  'focus-visible:border-ring focus-visible:ring-ring/20 focus-visible:ring-2 focus-visible:ring-offset-0',
  // Invalid states
  'aria-invalid:border-destructive aria-invalid:ring-destructive/20 aria-invalid:ring-2',
  // Dark mode
  'dark:bg-input/30',
  // Disabled states
  'disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-60',
  // Readonly states
  'read-only:bg-muted read-only:cursor-default',
  // Shadow
  'shadow-sm',
  props.class,
))

function handleBlur(event: FocusEvent) {
  emits('blur', event)
}

function handleFocus(event: FocusEvent) {
  emits('focus', event)
}

function handleInput(event: Event) {
  emits('input', event)
}
</script>

<template>
  <input
    v-model="modelValue"
    :type="props.type"
    :placeholder="props.placeholder"
    :disabled="props.disabled"
    :readonly="props.readonly"
    :required="props.required"
    :autocomplete="props.autocomplete"
    :aria-label="props['aria-label']"
    :aria-describedby="props['aria-describedby']"
    :aria-invalid="props['aria-invalid']"
    :class="inputClasses"
    @blur="handleBlur"
    @focus="handleFocus"
    @input="handleInput"
  >
</template>
