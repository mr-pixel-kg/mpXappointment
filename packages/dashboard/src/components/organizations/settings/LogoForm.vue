<script setup lang="ts">
import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Loader2 } from 'lucide-vue-next';
import { toast } from 'vue-sonner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import PermissionButton from '@/components/PermissionButton.vue';
import { ImageCropDialog } from '@/components/settings';
import type { MediaResponse } from '@/types';

const { t } = useI18n();

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const VALID_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

const props = defineProps<{
  currentLogo?: MediaResponse | null;
  organizationInitials: string;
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
    toast.error(t('settings.avatar.fileTooLarge'));
    target.value = '';
    return;
  }

  if (!VALID_TYPES.includes(file.type)) {
    toast.error(t('settings.avatar.invalidType'));
    target.value = '';
    return;
  }

  selectedFile.value = file;
  showCropDialog.value = true;
  target.value = '';
}

function handleCrop(blob: Blob) {
  const file = new File([blob], 'logo.webp', {
    type: 'image/webp',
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
  <div class="flex items-center gap-5">
    <Avatar
      :key="props.currentLogo?.url ?? 'fallback'"
      class="size-16"
    >
      <AvatarImage
        :src="props.currentLogo?.url ?? ''"
        alt=""
      />
      <AvatarFallback class="text-lg">
        {{ props.organizationInitials }}
      </AvatarFallback>
    </Avatar>

    <div class="space-y-2">
      <input
        ref="fileInput"
        type="file"
        accept="image/png,image/jpeg,image/webp"
        class="hidden"
        :disabled="isDisabled"
        @change="handleFileSelect"
      >

      <div class="flex gap-2">
        <PermissionButton
          :allowed="!props.disabled"
          type="button"
          variant="outline"
          size="sm"
          :disabled="props.isLoading"
          @click="triggerFileInput"
        >
          <Loader2
            v-if="props.isLoading"
            class="animate-spin"
          />
          {{
            props.isLoading ? t('common.status.uploading') : t('organizations.settings.logoForm.upload')
          }}
        </PermissionButton>
        <PermissionButton
          v-if="props.currentLogo"
          :allowed="!props.disabled"
          type="button"
          variant="ghost"
          size="sm"
          :disabled="props.isLoading"
          @click="handleDelete"
        >
          {{ t('organizations.settings.logoForm.remove') }}
        </PermissionButton>
      </div>

      <p class="text-muted-foreground text-xs">
        {{ t('organizations.settings.logoForm.hint') }}
      </p>
    </div>

    <ImageCropDialog
      v-model:open="showCropDialog"
      :file="selectedFile"
      @crop="handleCrop"
    />
  </div>
</template>
