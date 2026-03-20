<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { Pencil, Upload, Trash2, Building } from 'lucide-vue-next';
import type { OrganizationResponseDto } from '@/types';
import { organizationsApi } from '@/api/organizations.api';
import { getApiErrorMessage } from '@/utils/error';
import { formatRelativeTime } from '@/utils/formatRelativeTime';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import ImageCropDialog from '@/components/settings/ImageCropDialog.vue';

const props = defineProps<{
  organization: OrganizationResponseDto;
}>();

const emit = defineEmits<{
  openEdit: [];
  updated: [];
}>();

const { t } = useI18n();

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const VALID_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

const fileInput = ref<HTMLInputElement | null>(null);
const isUploadingLogo = ref(false);
const showCropDialog = ref(false);
const selectedFile = ref<File | null>(null);

function getInitials(org: OrganizationResponseDto): string {
  return org.name.slice(0, 2).toUpperCase();
}

function triggerFileInput() {
  fileInput.value?.click();
}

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

async function handleCrop(blob: Blob) {
  const file = new File([blob], 'logo.webp', { type: 'image/webp' });
  isUploadingLogo.value = true;
  try {
    await organizationsApi.uploadLogo(props.organization.id, file);
    toast.success(t('admin.organizations.info.logoUploaded'));
    emit('updated');
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('admin.organizations.info.logoUploadError')));
  } finally {
    isUploadingLogo.value = false;
  }
}

async function handleLogoDelete() {
  isUploadingLogo.value = true;
  try {
    await organizationsApi.deleteLogo(props.organization.id);
    toast.success(t('admin.organizations.info.logoDeleted'));
    emit('updated');
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('admin.organizations.info.logoDeleteError')));
  } finally {
    isUploadingLogo.value = false;
  }
}
</script>

<template>
  <Card>
    <CardHeader class="flex flex-row items-start justify-between">
      <div class="flex items-center gap-2">
        <Building class="text-muted-foreground h-5 w-5" />
        <div>
          <CardTitle>{{ t('admin.organizations.info.title') }}</CardTitle>
          <CardDescription>{{ t('admin.organizations.info.description') }}</CardDescription>
        </div>
      </div>
      <Button
        variant="outline"
        size="sm"
        @click="emit('openEdit')"
      >
        <Pencil class="mr-2 h-4 w-4" />
        {{ t('common.actions.edit') }}
      </Button>
    </CardHeader>
    <CardContent class="space-y-4">
      <div class="flex items-center gap-4">
        <div class="group relative">
          <Avatar class="h-16 w-16">
            <AvatarImage
              v-if="organization.logo?.url"
              :src="organization.logo.url"
              :alt="organization.name"
            />
            <AvatarFallback class="text-lg">
              {{ getInitials(organization) }}
            </AvatarFallback>
          </Avatar>
          <div class="absolute -right-1 -bottom-1 flex gap-0.5">
            <Button
              variant="outline"
              size="icon"
              class="h-6 w-6 rounded-full"
              :disabled="isUploadingLogo"
              @click="triggerFileInput"
            >
              <Upload class="h-3 w-3" />
              <span class="sr-only">{{ t('admin.organizations.info.uploadLogo') }}</span>
            </Button>
            <Button
              v-if="organization.logo?.url"
              variant="outline"
              size="icon"
              class="h-6 w-6 rounded-full"
              :disabled="isUploadingLogo"
              @click="handleLogoDelete"
            >
              <Trash2 class="h-3 w-3" />
              <span class="sr-only">{{ t('admin.organizations.info.deleteLogo') }}</span>
            </Button>
          </div>
          <input
            ref="fileInput"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            class="hidden"
            @change="handleFileSelect"
          >
        </div>
        <div>
          <h3 class="text-lg font-semibold">
            {{ organization.name }}
          </h3>
          <p class="text-muted-foreground text-sm">
            {{ organization.slug }}
          </p>
        </div>
      </div>

      <Separator />

      <div class="grid gap-3">
        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{ t('admin.common.id') }}</span>
          <span class="font-mono text-sm font-medium">{{ organization.id }}</span>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{ t('admin.common.paid') }}</span>
          <Badge :variant="organization.paid ? 'default' : 'secondary'">
            {{ organization.paid ? t('organizations.plan.paid') : t('organizations.plan.free') }}
          </Badge>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{ t('admin.labels.created') }}</span>
          <span class="text-sm font-medium">{{ formatRelativeTime(organization.createdAt) }}</span>
        </div>
      </div>
    </CardContent>

    <ImageCropDialog
      v-model:open="showCropDialog"
      :file="selectedFile"
      @crop="handleCrop"
    />
  </Card>
</template>
