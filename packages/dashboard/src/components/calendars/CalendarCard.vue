<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Globe, Link2, Lock } from 'lucide-vue-next';
import { Card, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { getContrastColor } from '@/utils/color';
import type { CalendarResponseDto } from '@/types';

const { t } = useI18n();

const props = defineProps<{
  calendar: CalendarResponseDto;
}>();

const emit = defineEmits<{
  click: [];
  showPromotedLinks: [];
}>();

function getInitials(name: string) {
  if (!name) return '';
  return name.charAt(0).toUpperCase() + (name.charAt(1)?.toUpperCase() || '');
}

function getMemberInitials(firstName: string, lastName: string) {
  const first = firstName?.charAt(0)?.toUpperCase() || '';
  const last = lastName?.charAt(0)?.toUpperCase() || '';
  return first + last || '?';
}

const isPublic = computed(() => props.calendar.visibility === 'organization');
const isLocked = computed(() => props.calendar.visibility === 'private' && !props.calendar.role);
const promotedLinkCount = computed(() => props.calendar.promotedLinkCount ?? 0);
const showPromotedEntry = computed(() => isLocked.value && promotedLinkCount.value > 0);
const dimClass = computed(() => (isLocked.value ? 'opacity-50' : ''));
const sortedMembers = computed(() => {
  const members = props.calendar.members || [];
  return [...members].sort((a, b) => {
    if (a.role === 'owner') return -1;
    if (b.role === 'owner') return 1;
    return 0;
  });
});
const displayedMembers = computed(() => sortedMembers.value.slice(0, 4));
const remainingMembersCount = computed(() => Math.max(0, sortedMembers.value.length - 4));
</script>

<template>
  <Card
    class="relative flex h-48 flex-col gap-0 overflow-hidden p-4"
    :class="isLocked ? 'border-border/50 bg-card/50' : 'cursor-pointer'"
    @click="!isLocked && emit('click')"
  >
    <div
      class="absolute inset-y-0 left-0 w-1"
      :class="dimClass"
      :style="{ backgroundColor: calendar.color || '#6b7280' }"
    />
    <div
      class="absolute top-4 right-4 flex items-center gap-3"
      :class="dimClass"
    >
      <span class="relative flex h-3 w-3">
        <span
          class="absolute inline-flex h-full w-full rounded-full"
          :class="calendar.isActive ? 'animate-ping bg-green-400' : 'bg-gray-400'"
        />
        <span
          class="relative inline-flex h-3 w-3 rounded-full"
          :class="calendar.isActive ? 'bg-green-500' : 'bg-gray-500'"
          :title="calendar.isActive ? t('calendars.status.active') : t('calendars.status.inactive')"
        />
      </span>
    </div>

    <div
      class="mb-3 flex items-start gap-3"
      :class="dimClass"
    >
      <Avatar class="h-10 w-10 rounded-md">
        <AvatarImage
          v-if="calendar.avatar?.url"
          :src="calendar.avatar.url"
          class="object-cover"
        />
        <AvatarFallback
          class="text-xs text-white"
          :style="{ backgroundColor: calendar.color || '#6b7280' }"
        >
          {{ getInitials(calendar.name) }}
        </AvatarFallback>
      </Avatar>

      <div class="min-w-0 flex-1">
        <CardTitle class="truncate text-base leading-tight">
          {{ calendar.name }}
        </CardTitle>
        <div
          v-if="calendar.tags?.length"
          class="mt-1 flex gap-1 overflow-x-auto"
          style="-ms-overflow-style: none; scrollbar-width: none"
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
      </div>
    </div>

    <CardDescription
      class="flex-1 overflow-hidden text-xs text-ellipsis"
      :class="dimClass"
      style="hyphens: auto; word-break: break-word"
    >
      {{ calendar.description || t('calendars.noDescription') }}
    </CardDescription>

    <CardFooter class="mt-auto w-full p-0">
      <div class="flex w-full items-center justify-between">
        <div
          v-if="displayedMembers.length > 0"
          class="*:data-[slot=avatar]:border-card flex flex-row-reverse -space-x-2 space-x-reverse"
          :class="dimClass"
        >
          <Avatar
            v-if="remainingMembersCount > 0"
            class="h-7 w-7 rounded-full"
          >
            <AvatarFallback class="bg-muted text-xs">
              +{{ remainingMembersCount }}
            </AvatarFallback>
          </Avatar>
          <Avatar
            v-for="member in [...displayedMembers].reverse()"
            :key="member.id"
            class="h-7 w-7 rounded-full"
          >
            <AvatarImage :src="member.user.avatar?.url ?? ''" />
            <AvatarFallback class="text-xs">
              {{ getMemberInitials(member.user.firstName, member.user.lastName) }}
            </AvatarFallback>
          </Avatar>
        </div>
        <div v-else />

        <div class="flex items-center gap-1">
          <Badge
            v-if="showPromotedEntry"
            as="button"
            type="button"
            variant="outline"
            class="hover:border-primary/60 hover:text-primary hover:bg-accent cursor-pointer transition-colors"
            :title="t('calendars.promotedLinks.openAction')"
            @click.stop="emit('showPromotedLinks')"
          >
            <Link2 />
            {{ t('calendars.promotedLinks.label') }}
          </Badge>
          <Badge
            :variant="isPublic ? 'default' : 'secondary'"
            class="text-xs"
            :class="dimClass"
          >
            <Globe
              v-if="isPublic"
              class="mr-1 h-3 w-3"
            />
            <Lock
              v-else
              class="mr-1 h-3 w-3"
            />
            {{
              isPublic ? t('calendars.visibility.organization') : t('calendars.visibility.private')
            }}
          </Badge>
        </div>
      </div>
    </CardFooter>
  </Card>
</template>
