<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Pencil, Upload, Trash2 } from 'lucide-vue-next';
import { toast } from 'vue-sonner';
import type { AdminUserDetailResponseDto } from '@/types';
import { usersApi } from '@/api/users.api';
import { getApiErrorMessage } from '@/utils/error';
import { formatRelativeTime } from '@/utils/formatRelativeTime';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import ImageCropDialog from '@/components/settings/ImageCropDialog.vue';

const props = defineProps<{
  user: AdminUserDetailResponseDto;
}>();

const emit = defineEmits<{
  openEdit: [];
  updated: [];
}>();

const { t } = useI18n();

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const VALID_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

const fileInput = ref<HTMLInputElement | null>(null);
const isUploadingAvatar = ref(false);
const showCropDialog = ref(false);
const selectedFile = ref<File | null>(null);

function getInitials(u: AdminUserDetailResponseDto): string {
  if (u.firstName && u.lastName) {
    return `${u.firstName[0]}${u.lastName[0]}`.toUpperCase();
  }
  return u.username.slice(0, 2).toUpperCase();
}

function getFullName(): string {
  return [props.user.firstName, props.user.lastName].filter(Boolean).join(' ');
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
  const file = new File([blob], 'avatar.webp', { type: 'image/webp' });
  isUploadingAvatar.value = true;
  try {
    await usersApi.adminUploadAvatar(props.user.id, file);
    toast.success(t('admin.users.info.avatarUploaded'));
    emit('updated');
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('admin.users.info.avatarUploadError')));
  } finally {
    isUploadingAvatar.value = false;
  }
}

async function handleAvatarDelete() {
  isUploadingAvatar.value = true;
  try {
    await usersApi.adminDeleteAvatar(props.user.id);
    toast.success(t('admin.users.info.avatarDeleted'));
    emit('updated');
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('admin.users.info.avatarDeleteError')));
  } finally {
    isUploadingAvatar.value = false;
  }
}
</script>

<template>
  <Card>
    <CardHeader class="flex flex-row items-start justify-between">
      <div>
        <CardTitle>{{ t('admin.users.info.title') }}</CardTitle>
        <CardDescription>{{ t('admin.users.info.description') }}</CardDescription>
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
              v-if="user.avatar?.url"
              :src="user.avatar.url"
              :alt="user.username"
            />
            <AvatarFallback class="text-lg">
              {{ getInitials(user) }}
            </AvatarFallback>
          </Avatar>
          <div class="absolute -right-1 -bottom-1 flex gap-0.5">
            <Button
              variant="outline"
              size="icon"
              class="h-6 w-6 rounded-full"
              :disabled="isUploadingAvatar"
              @click="triggerFileInput"
            >
              <Upload class="h-3 w-3" />
              <span class="sr-only">{{ t('admin.users.info.uploadAvatar') }}</span>
            </Button>
            <Button
              v-if="user.avatar?.url"
              variant="outline"
              size="icon"
              class="h-6 w-6 rounded-full"
              :disabled="isUploadingAvatar"
              @click="handleAvatarDelete"
            >
              <Trash2 class="h-3 w-3" />
              <span class="sr-only">{{ t('admin.users.info.deleteAvatar') }}</span>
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
            {{ user.username }}
          </h3>
          <p
            v-if="getFullName()"
            class="text-muted-foreground text-sm"
          >
            {{ getFullName() }}
          </p>
        </div>
      </div>

      <Separator />

      <div class="grid gap-3">
        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{ t('admin.labels.email') }}</span>
          <div class="flex items-center gap-2">
            <span class="text-sm font-medium">{{ user.email }}</span>
            <Badge
              :variant="user.emailVerifiedAt ? 'secondary' : 'outline'"
              :class="
                user.emailVerifiedAt
                  ? 'border-green-500/50 bg-green-500/10 text-green-600'
                  : 'text-muted-foreground'
              "
            >
              {{ user.emailVerifiedAt ? t('admin.common.verified') : t('admin.common.unverified') }}
            </Badge>
          </div>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{ t('admin.labels.role') }}</span>
          <Badge variant="secondary">
            {{ t(`roles.${user.role}`) }}
          </Badge>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{ t('admin.labels.created') }}</span>
          <span class="text-sm font-medium">{{ formatRelativeTime(user.createdAt) }}</span>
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
