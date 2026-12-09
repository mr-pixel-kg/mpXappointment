<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Loader2, Upload, Trash2 } from 'lucide-vue-next';
import { toast } from 'vue-sonner';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field';
import PermissionButton from '@/components/PermissionButton.vue';
import { ImageCropDialog } from '@/components/settings';
import ChromeTabMockup from './ChromeTabMockup.vue';
import FormBrowserTitleField from './FormBrowserTitleField.vue';
import type { UpdateFormDto } from '@/types';

const { t } = useI18n();

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const VALID_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

const props = defineProps<{
  faviconUrl?: string | null;
  browserTitle: string;
  formName: string;
  organizationName?: string;
  faviconLoading?: boolean;
  isSaving?: boolean;
  canEditFavicon?: boolean;
}>();

const emit = defineEmits<{
  upload: [file: File];
  deleteFavicon: [];
  submit: [data: UpdateFormDto];
}>();

const title = ref(props.browserTitle);

watch(
  () => props.browserTitle,
  (value) => {
    title.value = value;
  },
);

const hasChanges = computed(() => title.value !== props.browserTitle);

const previewTitle = computed(() => {
  const values: Record<string, string> = {
    formName: props.formName,
    organizationName:
      props.organizationName || t('forms.settings.browserTab.variables.organizationName'),
    calendarName: t('forms.settings.browserTab.variables.calendarName'),
  };
  const resolved = title.value.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
  return resolved.trim() || props.formName;
});

const fileInput = ref<HTMLInputElement | null>(null);
const showCropDialog = ref(false);
const selectedFile = ref<File | null>(null);

function handleFileSelect(event: Event) {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  target.value = '';
  if (!file) return;

  if (file.size > MAX_FILE_SIZE) {
    toast.error(t('forms.settings.favicon.fileTooLarge'));
    return;
  }
  if (!VALID_TYPES.includes(file.type)) {
    toast.error(t('forms.settings.favicon.invalidType'));
    return;
  }

  selectedFile.value = file;
  showCropDialog.value = true;
}

function handleCrop(blob: Blob) {
  emit('upload', new File([blob], 'favicon.png', { type: 'image/png' }));
}

function handleSubmit(event: Event) {
  event.preventDefault();
  emit('submit', { browserTitle: title.value || undefined });
}
</script>

<template>
  <form
    class="flex flex-col"
    @submit="handleSubmit"
  >
    <FieldGroup class="gap-6">
      <div class="bg-muted/50 overflow-hidden rounded-lg border pt-6 pl-6">
        <ChromeTabMockup
          :favicon-url="faviconUrl"
          :title="previewTitle"
        />
      </div>

      <Field>
        <FieldLabel>{{ t('forms.settings.favicon.title') }}</FieldLabel>
        <input
          ref="fileInput"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          class="hidden"
          @change="handleFileSelect"
        >
        <div class="flex flex-wrap gap-2">
          <PermissionButton
            :allowed="!!canEditFavicon"
            type="button"
            variant="outline"
            :disabled="faviconLoading"
            @click="fileInput?.click()"
          >
            <Loader2
              v-if="faviconLoading"
              class="animate-spin"
            />
            <Upload v-else />
            {{ faviconLoading ? t('common.status.uploading') : t('forms.settings.favicon.upload') }}
          </PermissionButton>
          <PermissionButton
            v-if="faviconUrl"
            :allowed="!!canEditFavicon"
            type="button"
            variant="outline"
            :disabled="faviconLoading"
            @click="emit('deleteFavicon')"
          >
            <Trash2 />
            {{ t('forms.settings.favicon.remove') }}
          </PermissionButton>
        </div>
        <FieldDescription>{{ t('forms.settings.favicon.hint') }}</FieldDescription>
      </Field>

      <Field>
        <FieldLabel>
          {{ t('forms.settings.browserTab.titleLabel') }}
          <span class="text-muted-foreground font-normal">({{ t('common.labels.optional') }})</span>
        </FieldLabel>
        <FormBrowserTitleField
          v-model="title"
          :disabled="isSaving"
        />
        <FieldDescription>{{ t('forms.settings.browserTab.titleDescription') }}</FieldDescription>
      </Field>

      <div class="flex justify-end">
        <Button
          type="submit"
          :disabled="!hasChanges || isSaving"
        >
          <Loader2
            v-if="isSaving"
            class="animate-spin"
          />
          {{ isSaving ? t('common.status.saving') : t('common.actions.saveChanges') }}
        </Button>
      </div>
    </FieldGroup>
  </form>

  <ImageCropDialog
    v-model:open="showCropDialog"
    :file="selectedFile"
    @crop="handleCrop"
  />
</template>
