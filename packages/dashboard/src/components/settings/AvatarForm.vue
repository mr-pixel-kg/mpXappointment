<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Loader2, Upload, Trash2 } from 'lucide-vue-next';
import { toast } from 'vue-sonner';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import ImageCropDialog from './ImageCropDialog.vue';
import type { MediaResponse } from '@/types';

const { t } = useI18n();

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const VALID_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

defineProps<{
  currentAvatar?: MediaResponse | null;
  userInitials: string;
  isLoading?: boolean;
}>();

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
  const file = new File([blob], 'avatar.webp', {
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
  <div class="flex items-center gap-6">
    <Avatar class="h-24 w-24">
      <AvatarImage
        :src="currentAvatar?.url ?? ''"
        alt="Avatar"
      />
      <AvatarFallback class="text-2xl">
        {{ userInitials }}
      </AvatarFallback>
    </Avatar>

    <div class="flex flex-col gap-3">
      <input
        ref="fileInput"
        type="file"
        accept="image/png,image/jpeg,image/webp"
        class="hidden"
        @change="handleFileSelect"
      >

      <div class="flex gap-2">
        <Button
          type="button"
          variant="outline"
          :disabled="isLoading"
          @click="triggerFileInput"
        >
          <Loader2
            v-if="isLoading"
            class="animate-spin"
          />
          <Upload
            v-else
            class="h-4 w-4"
          />
          {{ isLoading ? t('common.status.uploading') : t('settings.avatar.upload') }}
        </Button>

        <Button
          v-if="currentAvatar"
          type="button"
          variant="outline"
          :disabled="isLoading"
          @click="handleDelete"
        >
          <Trash2 class="h-4 w-4" />
          {{ t('settings.avatar.remove') }}
        </Button>
      </div>

      <p class="text-muted-foreground text-sm">
        {{ t('settings.avatar.hint') }}
      </p>
    </div>

    <ImageCropDialog
      v-model:open="showCropDialog"
      :file="selectedFile"
      @crop="handleCrop"
    />
  </div>
</template>
