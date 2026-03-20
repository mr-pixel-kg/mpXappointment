<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useTimeAgo } from '@vueuse/core';
import { Globe, Lock, Clock, Users } from 'lucide-vue-next';
import { Card, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { getContrastColor } from '@/utils/color';
import type { FormResponseDto } from '@/types';

const { t } = useI18n();

const props = defineProps<{
  form: FormResponseDto;
}>();

const emit = defineEmits<{
  click: [];
}>();

function getMemberInitials(firstName: string, lastName: string) {
  const first = firstName?.charAt(0)?.toUpperCase() || '';
  const last = lastName?.charAt(0)?.toUpperCase() || '';
  return first + last || '?';
}

const isPublic = computed(() => props.form.visibility === 'organization');
const isLocked = computed(() => props.form.visibility === 'private' && !props.form.role);
const sortedMembers = computed(() => {
  const members = props.form.members || [];
  return [...members].sort((a, b) => {
    if (a.role === 'owner') return -1;
    if (b.role === 'owner') return 1;
    return 0;
  });
});
const displayedMembers = computed(() => sortedMembers.value.slice(0, 3));
const remainingMembersCount = computed(() => Math.max(0, sortedMembers.value.length - 3));
const memberCount = computed(() => props.form.members?.length || 0);

const timeAgo = useTimeAgo(() => new Date(props.form.updatedAt));
</script>

<template>
  <Card
    class="group relative flex h-36 flex-col gap-0 overflow-hidden p-4"
    :class="isLocked ? 'opacity-50' : 'cursor-pointer'"
    @click="!isLocked && emit('click')"
  >
    <div
      class="absolute inset-y-0 left-0 w-1"
      :style="{ backgroundColor: form.color || '#6b7280' }"
    />
    <div class="flex items-center gap-2">
      <Avatar class="h-6 w-6 shrink-0">
        <AvatarImage
          v-if="form.faviconUrl"
          :src="form.faviconUrl"
        />
        <AvatarFallback
          class="text-[10px]"
          :style="form.color ? { backgroundColor: form.color, color: 'white' } : {}"
        >
          {{ form.name.slice(0, 2).toUpperCase() }}
        </AvatarFallback>
      </Avatar>
      <CardTitle class="truncate text-base leading-tight">
        {{ form.name }}
      </CardTitle>
      <Badge
        :variant="form.isActive ? 'default' : 'secondary'"
        class="shrink-0 text-xs"
      >
        {{ form.isActive ? t('forms.status.active') : t('forms.status.inactive') }}
      </Badge>
    </div>
    <CardDescription
      class="mt-1 flex-1 truncate text-xs"
      style="hyphens: auto; word-break: break-word"
    >
      {{ form.description || t('forms.noDescription') }}
    </CardDescription>

    <div
      v-if="form.tags?.length"
      class="mt-2 flex gap-1 overflow-x-auto"
      style="-ms-overflow-style: none; scrollbar-width: none"
    >
      <Badge
        v-for="tag in form.tags"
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

    <div class="text-muted-foreground mt-4 flex items-center justify-between gap-2 text-xs">
      <div class="flex items-center gap-2">
        <span class="flex items-center gap-1">
          <Clock class="h-3 w-3" />
          {{ timeAgo }}
        </span>
      </div>

      <div class="flex items-center gap-2">
        <div
          v-if="displayedMembers.length > 0"
          class="*:data-[slot=avatar]:border-card flex flex-row-reverse -space-x-1.5 space-x-reverse"
        >
          <Avatar
            v-if="remainingMembersCount > 0"
            class="h-5 w-5 rounded-full"
          >
            <AvatarFallback class="bg-muted text-[8px]">
              +{{ remainingMembersCount }}
            </AvatarFallback>
          </Avatar>
          <Avatar
            v-for="member in [...displayedMembers].reverse()"
            :key="member.id"
            class="h-5 w-5 rounded-full"
          >
            <AvatarImage :src="member.user.avatar?.url ?? ''" />
            <AvatarFallback class="text-[8px]">
              {{ getMemberInitials(member.user.firstName, member.user.lastName) }}
            </AvatarFallback>
          </Avatar>
        </div>
        <span
          v-else
          class="flex items-center gap-1"
        >
          <Users class="h-3 w-3" />
          {{ memberCount }}
        </span>

        <Badge
          :variant="isPublic ? 'default' : 'secondary'"
          class="text-xs"
        >
          <Globe
            v-if="isPublic"
            class="mr-1 h-3 w-3"
          />
          <Lock
            v-else
            class="mr-1 h-3 w-3"
          />
          {{ isPublic ? t('forms.visibility.organization') : t('forms.visibility.private') }}
        </Badge>
      </div>
    </div>
  </Card>
</template>
