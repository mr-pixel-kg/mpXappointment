<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { ListFilter, Search, X, Check } from 'lucide-vue-next';
import type { EventTypeDto } from '@/types';

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';

const props = defineProps<{
  modelValue: string[];
  eventTypes: EventTypeDto[];
}>();

const emit = defineEmits<(e: 'update:modelValue', value: string[]) => void>();

const { t } = useI18n();

const isOpen = ref(false);
const searchQuery = ref('');

const filteredEventTypes = computed(() => {
  if (!searchQuery.value) return props.eventTypes;
  const query = searchQuery.value.toLowerCase();
  return props.eventTypes.filter((et) => et.value.toLowerCase().includes(query));
});

watch(isOpen, (open) => {
  if (open) {
    searchQuery.value = '';
  }
});

function isSelected(value: string): boolean {
  return props.modelValue.includes(value);
}

function toggleEventType(value: string) {
  if (isSelected(value)) {
    emit(
      'update:modelValue',
      props.modelValue.filter((v) => v !== value),
    );
  } else {
    emit('update:modelValue', [...props.modelValue, value]);
  }
}

function clearSelection(event: MouseEvent) {
  event.stopPropagation();
  event.preventDefault();
  emit('update:modelValue', []);
}
</script>

<template>
  <div class="relative inline-flex">
    <Popover v-model:open="isOpen">
      <PopoverTrigger as-child>
        <Button
          variant="outline"
          :class="[props.modelValue.length > 0 ? 'border-primary pr-8!' : '']"
        >
          <ListFilter class="mr-2 h-4 w-4 shrink-0" />
          <span class="truncate">
            {{ t('admin.audit.eventTypes') }}
          </span>
          <Badge
            v-if="props.modelValue.length > 0"
            variant="secondary"
            class="ml-1.5 h-5 min-w-5 px-1.5 text-xs"
          >
            {{ props.modelValue.length }}
          </Badge>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        class="w-80 p-0"
        align="start"
      >
        <div class="border-b p-3">
          <div class="relative">
            <Search
              class="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
            />
            <Input
              v-model="searchQuery"
              :placeholder="t('admin.filters.searchEventTypes')"
              class="pl-9"
            />
          </div>
        </div>

        <ScrollArea class="h-64">
          <div
            v-if="filteredEventTypes.length === 0"
            class="text-muted-foreground p-6 text-center text-sm"
          >
            {{ t('common.labels.noResults') }}
          </div>

          <div
            v-else
            class="p-1"
          >
            <button
              v-for="eventType in filteredEventTypes"
              :key="eventType.value"
              class="hover:bg-accent flex w-full items-center gap-3 rounded-md p-2 text-left transition-colors"
              :class="{ 'bg-accent': isSelected(eventType.value) }"
              @click="toggleEventType(eventType.value)"
            >
              <div
                class="flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border"
                :class="
                  isSelected(eventType.value)
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-muted-foreground/30'
                "
              >
                <Check
                  v-if="isSelected(eventType.value)"
                  class="h-3 w-3"
                />
              </div>
              <div class="min-w-0 flex-1">
                <span class="text-sm">{{ eventType.value }}</span>
                <span class="text-muted-foreground ml-1 text-xs">({{ eventType.count }})</span>
              </div>
            </button>
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
    <button
      v-if="props.modelValue.length > 0"
      type="button"
      class="hover:text-destructive text-muted-foreground absolute top-1/2 right-2 -translate-y-1/2"
      @click="clearSelection"
    >
      <X class="h-4 w-4" />
    </button>
  </div>
</template>
