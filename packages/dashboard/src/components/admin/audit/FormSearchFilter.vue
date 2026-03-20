<script setup lang="ts">
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useDebounceFn } from '@vueuse/core';
import { FileText, Search, X, Loader2 } from 'lucide-vue-next';
import { formsApi } from '@/api/forms.api';
import type { AdminFormResponseDto } from '@/types';

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';

export interface SelectedForm {
  id: string;
  name: string;
  slug: string;
}

const props = defineProps<{
  modelValue?: SelectedForm | null;
}>();

const emit = defineEmits<(e: 'update:modelValue', value: SelectedForm | null) => void>();

const { t } = useI18n();

const isOpen = ref(false);
const searchQuery = ref('');
const forms = ref<AdminFormResponseDto[]>([]);
const isLoading = ref(false);

function getInitials(form: AdminFormResponseDto): string {
  return form.name.slice(0, 2).toUpperCase();
}

async function searchForms(query: string) {
  isLoading.value = true;
  try {
    const response = await formsApi.findAllAdmin({
      search: query || undefined,
      limit: 20,
    });
    forms.value = response.items;
  } catch {
    forms.value = [];
  } finally {
    isLoading.value = false;
  }
}

const debouncedSearch = useDebounceFn((query: string) => {
  void searchForms(query);
}, 300);

watch(searchQuery, (value) => {
  debouncedSearch(value);
});

watch(isOpen, (open) => {
  if (open) {
    searchQuery.value = '';
    void searchForms('');
  }
});

function selectForm(form: AdminFormResponseDto) {
  emit('update:modelValue', {
    id: form.id,
    name: form.name,
    slug: form.slug,
  });
  isOpen.value = false;
}

function clearSelection(event: MouseEvent) {
  event.stopPropagation();
  event.preventDefault();
  emit('update:modelValue', null);
}
</script>

<template>
  <div class="relative inline-flex">
    <Popover v-model:open="isOpen">
      <PopoverTrigger as-child>
        <Button
          variant="outline"
          :class="[props.modelValue ? 'border-primary pr-8!' : '']"
        >
          <FileText class="mr-2 h-4 w-4 shrink-0" />
          <span class="max-w-32 truncate">
            {{ props.modelValue?.name ?? t('admin.filters.allForms') }}
          </span>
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
              :placeholder="t('admin.filters.searchForms')"
              class="pl-9"
            />
          </div>
        </div>

        <ScrollArea class="h-64">
          <div
            v-if="isLoading"
            class="space-y-2 p-3"
          >
            <div
              v-for="i in 5"
              :key="i"
              class="flex items-center gap-3"
            >
              <Skeleton class="h-8 w-8 rounded-[20%]" />
              <div class="flex-1 space-y-1">
                <Skeleton class="h-4 w-24" />
                <Skeleton class="h-3 w-20" />
              </div>
            </div>
          </div>

          <div
            v-else-if="forms.length === 0"
            class="text-muted-foreground p-6 text-center text-sm"
          >
            {{ t('common.labels.noResults') }}
          </div>

          <div
            v-else
            class="p-1"
          >
            <button
              v-for="form in forms"
              :key="form.id"
              class="hover:bg-accent flex w-full items-center gap-3 rounded-md p-2 text-left transition-colors"
              :class="{ 'bg-accent': props.modelValue?.id === form.id }"
              @click="selectForm(form)"
            >
              <div
                class="bg-muted flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-md text-xs font-medium"
              >
                <img
                  v-if="form.faviconUrl"
                  :src="form.faviconUrl"
                  :alt="form.name"
                  class="h-full w-full object-cover"
                >
                <span v-else>{{ getInitials(form) }}</span>
              </div>
              <div class="min-w-0 flex-1">
                <div class="truncate text-sm font-medium">
                  {{ form.name }}
                </div>
                <div class="text-muted-foreground truncate text-xs">
                  {{ form.slug }}
                </div>
              </div>
            </button>
          </div>
        </ScrollArea>

        <div
          v-if="isLoading"
          class="text-muted-foreground flex items-center justify-center gap-2 border-t p-2 text-xs"
        >
          <Loader2 class="h-3 w-3 animate-spin" />
          {{ t('common.status.loading') }}
        </div>
      </PopoverContent>
    </Popover>
    <button
      v-if="props.modelValue"
      type="button"
      class="hover:text-destructive text-muted-foreground absolute top-1/2 right-2 -translate-y-1/2"
      @click="clearSelection"
    >
      <X class="h-4 w-4" />
    </button>
  </div>
</template>
