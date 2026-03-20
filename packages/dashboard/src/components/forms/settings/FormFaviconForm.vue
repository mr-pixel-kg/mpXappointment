<script setup lang="ts">
import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Loader2, Upload, Trash2 } from 'lucide-vue-next';
import { toast } from 'vue-sonner';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ImageCropDialog } from '@/components/settings';
import ChromeTabMockup from './ChromeTabMockup.vue';

const { t } = useI18n();

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const VALID_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

const props = defineProps<{
  currentFaviconUrl?: string | null;
  browserTitle?: string | null;
  isLoading?: boolean;
  disabled?: boolean;
}>();

const isDisabled = computed(() => props.disabled || props.isLoading);

const emit = defineEmits<{
  upload: [file: File];
  delete: [];
}>();

const fileInput = ref<HTMLInputElement | null>(null);
const showCropDialog = ref(false);
const selectedFile = ref<File | null>(null);

function handleFileSelect(event: Event) {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];

  if (!file) return;

  if (file.size > MAX_FILE_SIZE) {
    toast.error(t('forms.settings.favicon.fileTooLarge'));
    target.value = '';
    return;
  }

  if (!VALID_TYPES.includes(file.type)) {
    toast.error(t('forms.settings.favicon.invalidType'));
    target.value = '';
    return;
  }

  selectedFile.value = file;
  showCropDialog.value = true;
  target.value = '';
}

function handleCrop(blob: Blob) {
  const file = new File([blob], 'favicon.png', {
    type: 'image/png',
  });
  emit('upload', file);
}

function triggerFileInput() {
  fileInput.value?.click();
}

function handleDelete() {
  emit('delete');
}
</script>

<template>
  <div class="relative flex items-end">
    <div class="relative z-10 flex-1">
      <input
        ref="fileInput"
        type="file"
        accept="image/png,image/jpeg,image/webp"
        class="hidden"
        :disabled="isDisabled"
        @change="handleFileSelect"
      >

      <div class="flex gap-2">
        <TooltipProvider v-if="props.disabled">
          <Tooltip>
            <TooltipTrigger as-child>
              <span>
                <Button
                  type="button"
                  variant="outline"
                  disabled
                >
                  <Upload class="h-4 w-4" />
                  {{ t('forms.settings.favicon.upload') }}
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent>
              <p>{{ t('common.permissions.noEditPermission') }}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <Button
          v-else
          type="button"
          variant="outline"
          :disabled="props.isLoading"
          @click="triggerFileInput"
        >
          <Loader2
            v-if="props.isLoading"
            class="animate-spin"
          />
          <Upload
            v-else
            class="h-4 w-4"
          />
          {{ props.isLoading ? t('common.status.uploading') : t('forms.settings.favicon.upload') }}
        </Button>

        <template v-if="props.currentFaviconUrl">
          <TooltipProvider v-if="props.disabled">
            <Tooltip>
              <TooltipTrigger as-child>
                <span>
                  <Button
                    type="button"
                    variant="outline"
                    disabled
                  >
                    <Trash2 class="h-4 w-4" />
                    {{ t('forms.settings.favicon.remove') }}
                  </Button>
                </span>
              </TooltipTrigger>
              <TooltipContent>
                <p>{{ t('common.permissions.noEditPermission') }}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <Button
            v-else
            type="button"
            variant="outline"
            :disabled="props.isLoading"
            @click="handleDelete"
          >
            <Trash2 class="h-4 w-4" />
            {{ t('forms.settings.favicon.remove') }}
          </Button>
        </template>
      </div>

      <p class="text-muted-foreground mt-3 text-sm">
        {{ t('forms.settings.favicon.hint') }}
      </p>
    </div>

    <ChromeTabMockup
      class="-mr-6 -mb-6 ml-auto hidden shrink-0 md:block"
      :favicon-url="props.currentFaviconUrl"
      :title="props.browserTitle"
    />

    <ImageCropDialog
      v-model:open="showCropDialog"
      :file="selectedFile"
      @crop="handleCrop"
    />
  </div>
</template>
