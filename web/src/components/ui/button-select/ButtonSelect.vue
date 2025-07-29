<script setup lang="ts">
import { ref, computed } from 'vue'
import { ChevronDown } from 'lucide-vue-next'

import { Button } from '@/components/ui/button'
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'

interface Option {
  value: string
  label: string
  icon?: any
  category?: string
}

const props = defineProps<{
  options: Option[]
  disabled?: boolean
  buttonText?: string
  icon?: any
}>()

const emit = defineEmits<{
  (e: 'select', value: string): void
  (e: 'click'): void
}>()

const selected = ref<string | null>(null)

const handleSelect = (val: unknown) => {
  if (typeof val === 'string') {
    emit('select', val)
    selected.value = null
  }
}

</script>

<template>
  <div class="inline-flex items-stretch rounded-md shadow-sm overflow-hidden border border-border bg-background">
    <Button
      variant="ghost"
      class="flex items-center gap-2 px-4 rounded-none"
      :disabled="disabled"
      @click="$emit('click')"
    >
      <component :is="icon" v-if="icon" class="w-4 h-4" />
      {{ buttonText || 'Add Step' }}
    </Button>



    <Select
      v-model="selected"
      :disabled="disabled || options.length === 0"
      @update:model-value="handleSelect"
    >
      <SelectTrigger class="w-10 ring-none active:ring-none border-none shadow-none justify-center rounded-none">
      </SelectTrigger>
      <SelectContent>
        <SelectItem
          v-for="opt in options"
          :key="opt.value"
          :value="opt.value"
        >
          <div class="flex items-center">
            <component
              :is="opt.icon"
              v-if="opt.icon"
              class="w-4 h-4 mr-2 text-blue-600"
            />
            <span class="font-medium">{{ opt.label }}</span>
            <span
              v-if="opt.category"
              :class="[
                'ml-2 px-2 py-0.5 text-xs rounded-full',
                opt.category === 'common'
                  ? 'bg-blue-100 text-blue-700'
                  : 'bg-gray-100 text-gray-700',
              ]"
            >
              {{ opt.category }}
            </span>
          </div>
        </SelectItem>
      </SelectContent>
    </Select>
  </div>
</template>