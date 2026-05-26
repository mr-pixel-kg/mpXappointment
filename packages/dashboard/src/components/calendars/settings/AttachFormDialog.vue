<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useDebounceFn } from '@vueuse/core';
import { storeToRefs } from 'pinia';
import { Loader2, Search, FileText, ChevronsUpDown } from 'lucide-vue-next';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { formsApi } from '@/api/forms.api';
import { useOrganizationStore } from '@/stores/organization.store';
import CalendarFormPolicyOverrides from './CalendarFormPolicyOverrides.vue';
import type {
  PolicyOverrideValues,
  CalendarPolicyDefaults,
} from './CalendarFormPolicyOverrides.vue';
import type {
  FormResponseDto,
  CalendarRole,
  AttachFormDto,
  CalendarFormResponseDto,
} from '@/types';

const { t } = useI18n();

const props = defineProps<{
  open: boolean;
  isLoading?: boolean;
  currentUserRole: CalendarRole | null;
  attachedForms: CalendarFormResponseDto[];
  calendarDefaults: CalendarPolicyDefaults;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  submit: [data: AttachFormDto];
}>();

const organizationStore = useOrganizationStore();
const { currentOrganizationId } = storeToRefs(organizationStore);

const searchQuery = ref('');
const searchResults = ref<FormResponseDto[]>([]);
const searchLoading = ref(false);
const selectedForm = ref<FormResponseDto | null>(null);

const slug = ref('');
const isActive = ref(true);
const confirmationRequired = ref(false);
const overrides = ref<PolicyOverrideValues>(emptyOverrides());

function emptyOverrides(): PolicyOverrideValues {
  return {
    bufferBeforeMin: null,
    bufferAfterMin: null,
    minBookingNoticeMin: null,
    maxAdvanceBookingDays: null,
    allowCancellation: null,
    cancellationCutoffMin: null,
  };
}

const debouncedSearch = useDebounceFn(async (query: string) => {
  if (!currentOrganizationId.value) {
    searchResults.value = [];
    return;
  }

  searchLoading.value = true;
  try {
    const response = await formsApi.findAll(currentOrganizationId.value, {
      search: query.trim() || undefined,
      limit: 20,
    });
    searchResults.value = response.items;
  } catch {
    searchResults.value = [];
  } finally {
    searchLoading.value = false;
  }
}, 300);

watch(
  () => props.open,
  async (isOpen) => {
    if (isOpen) {
      await debouncedSearch('');
    } else {
      resetForm();
    }
  },
);

watch(searchQuery, (query) => {
  debouncedSearch(query);
});

function resetForm() {
  searchQuery.value = '';
  searchResults.value = [];
  selectedForm.value = null;
  slug.value = '';
  isActive.value = true;
  confirmationRequired.value = false;
  overrides.value = emptyOverrides();
}

function generateUniqueSlug(baseSlug: string): string {
  const usedSlugs = new Set(props.attachedForms.map((cf) => cf.slug));
  if (!usedSlugs.has(baseSlug)) return baseSlug;
  let counter = 1;
  while (usedSlugs.has(`${baseSlug}-${counter}`)) counter++;
  return `${baseSlug}-${counter}`;
}

function selectForm(form: FormResponseDto) {
  selectedForm.value = form;
  slug.value = generateUniqueSlug(form.slug);
  searchQuery.value = '';
}

function clearSelection() {
  selectedForm.value = null;
  slug.value = '';
}

function close() {
  emit('update:open', false);
}

function handleSubmit() {
  if (!selectedForm.value) return;

  const data: AttachFormDto = {
    formId: selectedForm.value.id,
    slug: slug.value || undefined,
    isActive: isActive.value,
    confirmationRequired: confirmationRequired.value,
    bufferBeforeMin: overrides.value.bufferBeforeMin,
    bufferAfterMin: overrides.value.bufferAfterMin,
    minBookingNoticeMin: overrides.value.minBookingNoticeMin,
    maxAdvanceBookingDays: overrides.value.maxAdvanceBookingDays,
    allowCancellation: overrides.value.allowCancellation,
    cancellationCutoffMin: overrides.value.cancellationCutoffMin,
  };

  emit('submit', data);
}

const canSubmit = computed(() => !!selectedForm.value && !props.isLoading);
</script>

<template>
  <Dialog
    :open="open"
    @update:open="close"
  >
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{{ t('calendars.settings.attachFormDialog.title') }}</DialogTitle>
        <DialogDescription>
          {{ t('calendars.settings.attachFormDialog.description') }}
        </DialogDescription>
      </DialogHeader>

      <div class="max-h-[60vh] space-y-4 overflow-y-auto py-4">
        <div
          v-if="!selectedForm"
          class="space-y-2"
        >
          <Label>{{ t('calendars.settings.attachFormDialog.searchLabel') }}</Label>
          <div class="relative">
            <Search
              class="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
            />
            <Input
              v-model="searchQuery"
              type="text"
              :placeholder="t('calendars.settings.attachFormDialog.searchPlaceholder')"
              class="pl-9"
              :disabled="props.isLoading"
            />
          </div>

          <div
            v-if="searchLoading"
            class="space-y-2 pt-2"
          >
            <Skeleton class="h-14 w-full" />
            <Skeleton class="h-14 w-full" />
          </div>

          <ScrollArea
            v-else-if="searchResults.length > 0"
            class="h-48 rounded-md border"
          >
            <div class="p-2">
              <button
                v-for="form in searchResults"
                :key="form.id"
                type="button"
                class="hover:bg-muted flex w-full items-center gap-3 rounded-md p-2 text-left transition-colors"
                @click="selectForm(form)"
              >
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-2">
                    <p class="truncate font-medium">
                      {{ form.name }}
                    </p>
                    <Badge
                      v-if="form.isActive"
                      variant="secondary"
                      class="border-green-500/50 bg-green-500/10 text-green-600"
                    >
                      {{ t('forms.status.active') }}
                    </Badge>
                    <Badge
                      v-else
                      variant="secondary"
                      class="border-gray-500/50 bg-gray-500/10 text-gray-600"
                    >
                      {{ t('forms.status.inactive') }}
                    </Badge>
                  </div>
                  <p
                    v-if="form.description"
                    class="text-muted-foreground truncate text-sm"
                  >
                    {{ form.description }}
                  </p>
                </div>
              </button>
            </div>
          </ScrollArea>

          <p
            v-else-if="!searchLoading && searchResults.length === 0"
            class="text-muted-foreground py-4 text-center text-sm"
          >
            {{ t('calendars.settings.attachFormDialog.noResults') }}
          </p>
        </div>

        <div
          v-else
          class="space-y-4"
        >
          <Label>{{ t('calendars.settings.attachFormDialog.selectedForm') }}</Label>
          <div class="bg-muted/50 flex items-center gap-3 rounded-lg border p-3">
            <div class="min-w-0 flex-1">
              <p class="truncate font-medium">
                {{ selectedForm.name }}
              </p>
              <p
                v-if="selectedForm.description"
                class="text-muted-foreground truncate text-sm"
              >
                {{ selectedForm.description }}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              @click="clearSelection"
            >
              {{ t('common.actions.change') }}
            </Button>
          </div>

          <div class="space-y-4 pt-2">
            <div class="space-y-2">
              <Label for="booking-slug">{{
                t('calendars.settings.attachFormDialog.slugLabel')
              }}</Label>
              <Input
                id="booking-slug"
                v-model="slug"
                type="text"
                :placeholder="t('calendars.settings.attachFormDialog.slugPlaceholder')"
                :disabled="props.isLoading"
              />
              <p class="text-muted-foreground text-sm">
                {{ t('calendars.settings.attachFormDialog.slugDescription') }}
              </p>
            </div>

            <div class="flex items-center justify-between rounded-lg border p-4">
              <div class="space-y-0.5">
                <Label>{{ t('calendars.settings.attachFormDialog.isActiveLabel') }}</Label>
                <p class="text-muted-foreground text-sm">
                  {{ t('calendars.settings.attachFormDialog.isActiveDescription') }}
                </p>
              </div>
              <Switch
                v-model:model-value="isActive"
                :disabled="props.isLoading"
              />
            </div>

            <div class="flex items-center justify-between rounded-lg border p-4">
              <div class="space-y-0.5">
                <Label>{{ t('calendars.settings.attachFormDialog.confirmationLabel') }}</Label>
                <p class="text-muted-foreground text-sm">
                  {{ t('calendars.settings.attachFormDialog.confirmationDescription') }}
                </p>
              </div>
              <Switch
                v-model:model-value="confirmationRequired"
                :disabled="props.isLoading"
              />
            </div>

            <Collapsible
              :default-open="false"
              class="flex flex-col gap-2 border-t pt-4"
            >
              <div class="flex items-center justify-between gap-4">
                <Label>{{ t('calendars.settings.schedulingPolicy.overridesTitle') }}</Label>
                <CollapsibleTrigger as-child>
                  <Button
                    variant="ghost"
                    size="icon"
                    class="size-8"
                  >
                    <ChevronsUpDown class="h-4 w-4" />
                    <span class="sr-only">{{
                      t('calendars.settings.schedulingPolicy.overridesTitle')
                    }}</span>
                  </Button>
                </CollapsibleTrigger>
              </div>
              <CollapsibleContent class="flex flex-col gap-2">
                <CalendarFormPolicyOverrides
                  v-model="overrides"
                  :calendar-defaults="props.calendarDefaults"
                  :disabled="props.isLoading"
                />
              </CollapsibleContent>
            </Collapsible>
          </div>
        </div>
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          :disabled="props.isLoading"
          @click="close"
        >
          {{ t('common.actions.cancel') }}
        </Button>
        <Button
          :disabled="!canSubmit"
          @click="handleSubmit"
        >
          <Loader2
            v-if="props.isLoading"
            class="mr-2 h-4 w-4 animate-spin"
          />
          <FileText
            v-else
            class="mr-2 h-4 w-4"
          />
          {{
            props.isLoading
              ? t('common.status.adding')
              : t('calendars.settings.attachFormDialog.attach')
          }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
