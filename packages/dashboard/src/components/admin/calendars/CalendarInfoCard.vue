<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';
import { toast } from 'vue-sonner';
import { Pencil, ExternalLink, Calendar, Upload, Trash2 } from 'lucide-vue-next';
import type { CalendarResponseDto } from '@/types';
import { calendarsApi } from '@/api/calendars.api';
import { formatRelativeTime } from '@/utils/formatRelativeTime';
import { getApiErrorMessage } from '@/utils/error';
import { getContrastColor } from '@/utils/color';
import { buildReturnState } from '@/composables/useReturnNavigation';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import ImageCropDialog from '@/components/settings/ImageCropDialog.vue';

const props = defineProps<{
  calendar: CalendarResponseDto;
  organizationId: string;
  organizationName: string;
}>();

const emit = defineEmits<{
  openEdit: [];
  updated: [];
}>();

const { t } = useI18n();
const route = useRoute();
const router = useRouter();

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const VALID_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

const fileInputRef = ref<HTMLInputElement | null>(null);
const isUploadingAvatar = ref(false);
const showCropDialog = ref(false);
const selectedFile = ref<File | null>(null);

function getInitials(): string {
  return props.calendar.name.slice(0, 2).toUpperCase();
}

function navigateToOrganization() {
  router.push({
    name: 'admin-organization-detail',
    params: { organizationId: props.organizationId },
    state: buildReturnState(route),
  });
}

function triggerAvatarUpload() {
  fileInputRef.value?.click();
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
    await calendarsApi.uploadAvatar(props.organizationId, props.calendar.id, file);
    toast.success(t('admin.calendars.info.avatarUploaded'));
    emit('updated');
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('admin.calendars.info.avatarUploadError')));
  } finally {
    isUploadingAvatar.value = false;
  }
}

async function handleAvatarDelete() {
  isUploadingAvatar.value = true;
  try {
    await calendarsApi.deleteAvatar(props.organizationId, props.calendar.id);
    toast.success(t('admin.calendars.info.avatarDeleted'));
    emit('updated');
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('admin.calendars.info.avatarDeleteError')));
  } finally {
    isUploadingAvatar.value = false;
  }
}
</script>

<template>
  <Card>
    <CardHeader class="flex flex-row items-start justify-between">
      <div class="flex items-center gap-2">
        <Calendar class="text-muted-foreground h-5 w-5" />
        <div>
          <CardTitle>{{ t('admin.calendars.info.title') }}</CardTitle>
          <CardDescription>{{ t('admin.calendars.info.description') }}</CardDescription>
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
        <div class="relative">
          <Avatar class="h-16 w-16">
            <AvatarImage
              v-if="calendar.avatar?.url"
              :src="calendar.avatar.url"
              :alt="calendar.name"
            />
            <AvatarFallback
              class="text-lg"
              :style="calendar.color ? { backgroundColor: calendar.color, color: 'white' } : {}"
            >
              {{ getInitials() }}
            </AvatarFallback>
          </Avatar>
          <div class="absolute -right-1 -bottom-1 flex gap-0.5">
            <Button
              variant="secondary"
              size="icon"
              class="h-6 w-6 rounded-full"
              :disabled="isUploadingAvatar"
              @click="triggerAvatarUpload"
            >
              <Upload class="h-3 w-3" />
            </Button>
            <Button
              v-if="calendar.avatar?.url"
              variant="destructive"
              size="icon"
              class="h-6 w-6 rounded-full"
              :disabled="isUploadingAvatar"
              @click="handleAvatarDelete"
            >
              <Trash2 class="h-3 w-3" />
            </Button>
          </div>
          <input
            ref="fileInputRef"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            class="hidden"
            @change="handleFileSelect"
          >
        </div>
        <div>
          <h3 class="text-lg font-semibold">
            {{ calendar.name }}
          </h3>
          <p
            v-if="calendar.description"
            class="text-muted-foreground text-sm"
          >
            {{ calendar.description }}
          </p>
        </div>
      </div>

      <Separator />

      <div class="grid gap-3">
        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{
            t('admin.calendars.info.organization')
          }}</span>
          <Button
            variant="link"
            class="h-auto p-0"
            @click="navigateToOrganization"
          >
            {{ organizationName }}
            <ExternalLink class="ml-1 h-3 w-3" />
          </Button>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{ t('admin.calendars.info.slug') }}</span>
          <code class="font-mono text-sm font-medium">{{ calendar.slug }}</code>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{
            t('admin.calendars.info.visibility')
          }}</span>
          <Badge variant="outline">
            {{ t(`calendars.visibility.${calendar.visibility}`) }}
          </Badge>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{ t('admin.calendars.info.status') }}</span>
          <Badge
            :variant="calendar.isActive ? 'secondary' : 'outline'"
            :class="
              calendar.isActive
                ? 'border-green-500/50 bg-green-500/10 text-green-600'
                : 'text-muted-foreground'
            "
          >
            {{ calendar.isActive ? t('admin.common.active') : t('admin.common.inactive') }}
          </Badge>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{ t('admin.calendars.info.tags') }}</span>
          <div
            v-if="calendar.tags?.length"
            class="flex flex-wrap justify-end gap-1"
          >
            <Badge
              v-for="tag in calendar.tags"
              :key="tag.id"
              class="shrink-0 px-1.5 py-0 text-[10px]"
              :style="{
                backgroundColor: tag.color || '#6b7280',
                color: getContrastColor(tag.color),
                borderColor: tag.color || '#6b7280',
              }"
            >
              {{ tag.name }}
            </Badge>
          </div>
          <span
            v-else
            class="text-muted-foreground text-sm"
          >
            {{ t('admin.calendars.info.noTags') }}
          </span>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{
            t('admin.calendars.info.timezone')
          }}</span>
          <span class="text-sm font-medium">{{ calendar.timezone }}</span>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-muted-foreground text-sm">{{ t('admin.labels.created') }}</span>
          <span class="text-sm font-medium">{{ formatRelativeTime(calendar.createdAt) }}</span>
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
