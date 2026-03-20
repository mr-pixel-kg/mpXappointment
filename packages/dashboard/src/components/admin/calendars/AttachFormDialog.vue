<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { useDebounceFn } from '@vueuse/core';
import { Loader2, Search, FileText } from 'lucide-vue-next';
import type { AttachFormDto, FormResponseDto } from '@/types';
import { calendarFormsApi } from '@/api/calendar-forms.api';
import { formsApi } from '@/api/forms.api';
import { getApiErrorMessage } from '@/utils/error';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';

const props = defineProps<{
  open: boolean;
  organizationId: string;
  calendarId: string;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  attached: [];
}>();

const { t } = useI18n();

const searchQuery = ref('');
const searchResults = ref<FormResponseDto[]>([]);
const searchLoading = ref(false);
const selectedForm = ref<FormResponseDto | null>(null);
const isAttaching = ref(false);

const slug = ref('');
const isActive = ref(true);
const confirmationRequired = ref(false);

const attachedFormIds = ref<string[]>([]);

const availableForms = computed(() => {
  return searchResults.value.filter((form) => !attachedFormIds.value.includes(form.id));
});

const debouncedSearch = useDebounceFn(async (query: string) => {
  searchLoading.value = true;
  try {
    const response = await formsApi.findAll(props.organizationId, {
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
      try {
        const response = await calendarFormsApi.findAll(props.organizationId, props.calendarId);
        attachedFormIds.value = response.items.map((cf) => cf.form.id);
      } catch {
        attachedFormIds.value = [];
      }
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
  attachedFormIds.value = [];
}

function selectForm(form: FormResponseDto) {
  selectedForm.value = form;
  slug.value = form.slug;
  searchQuery.value = '';
}

function clearSelection() {
  selectedForm.value = null;
  slug.value = '';
}

function close() {
  emit('update:open', false);
}

async function handleSubmit() {
  if (!selectedForm.value) return;

  isAttaching.value = true;
  try {
    const payload: AttachFormDto = {
      formId: selectedForm.value.id,
      isActive: isActive.value,
      confirmationRequired: confirmationRequired.value,
    };

    if (slug.value && slug.value !== selectedForm.value.slug) {
      payload.slug = slug.value;
    }

    await calendarFormsApi.attach(props.organizationId, props.calendarId, payload);
    toast.success(t('admin.calendars.forms.attachSuccess'));
    emit('attached');
    emit('update:open', false);
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('admin.calendars.forms.attachError')));
  } finally {
    isAttaching.value = false;
  }
}

const canSubmit = computed(() => !!selectedForm.value && !isAttaching.value);
</script>

<template>
  <Dialog
    :open="props.open"
    @update:open="close"
  >
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{{ t('admin.calendars.forms.attachTitle') }}</DialogTitle>
        <DialogDescription>
          {{ t('admin.calendars.forms.attachDescription') }}
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-4 py-4">
        <div
          v-if="!selectedForm"
          class="space-y-2"
        >
          <Label>{{ t('admin.calendars.forms.selectForm') }}</Label>
          <div class="relative">
            <Search
              class="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
            />
            <Input
              v-model="searchQuery"
              type="text"
              :placeholder="t('admin.calendars.forms.selectFormPlaceholder')"
              class="pl-9"
              :disabled="isAttaching"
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
            v-else-if="availableForms.length > 0"
            class="h-48 rounded-md border"
          >
            <div class="p-2">
              <button
                v-for="form in availableForms"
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

          <div
            v-else-if="searchResults.length > 0 && availableForms.length === 0"
            class="text-muted-foreground py-4 text-center text-sm"
          >
            {{ t('calendars.settings.attachFormDialog.noFormsAvailable') }}
          </div>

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
              <Label for="booking-slug">{{ t('admin.calendars.forms.slugLabel') }}</Label>
              <Input
                id="booking-slug"
                v-model="slug"
                type="text"
                :placeholder="t('admin.calendars.forms.slugPlaceholder')"
                :disabled="isAttaching"
              />
              <p class="text-muted-foreground text-sm">
                {{ t('admin.calendars.forms.slugHint') }}
              </p>
            </div>

            <div class="flex items-center justify-between rounded-lg border p-4">
              <div class="space-y-0.5">
                <Label>{{ t('admin.calendars.forms.isActiveLabel') }}</Label>
                <p class="text-muted-foreground text-sm">
                  {{ t('admin.calendars.forms.isActiveHint') }}
                </p>
              </div>
              <Switch
                v-model:model-value="isActive"
                :disabled="isAttaching"
              />
            </div>

            <div class="flex items-center justify-between rounded-lg border p-4">
              <div class="space-y-0.5">
                <Label>{{ t('admin.calendars.forms.confirmationLabel') }}</Label>
                <p class="text-muted-foreground text-sm">
                  {{ t('admin.calendars.forms.confirmationHint') }}
                </p>
              </div>
              <Switch
                v-model:model-value="confirmationRequired"
                :disabled="isAttaching"
              />
            </div>
          </div>
        </div>
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          :disabled="isAttaching"
          @click="close"
        >
          {{ t('common.actions.cancel') }}
        </Button>
        <Button
          :disabled="!canSubmit"
          @click="handleSubmit"
        >
          <Loader2
            v-if="isAttaching"
            class="mr-2 h-4 w-4 animate-spin"
          />
          <FileText
            v-else
            class="mr-2 h-4 w-4"
          />
          {{ isAttaching ? t('common.status.adding') : t('admin.calendars.forms.attachForm') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
