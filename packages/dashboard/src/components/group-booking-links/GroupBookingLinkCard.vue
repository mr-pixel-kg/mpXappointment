<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Copy, FileText, Loader2, Pencil, Trash2 } from 'lucide-vue-next';
import { Card, CardDescription, CardFooter, CardTitle } from '@/components/ui/card';
import { AvatarGroup } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { formatRelativeTime } from '@/utils/formatRelativeTime';
import { toCalendarAvatarItem } from '@/utils/calendar-avatar';
import { resolveGroupBookingTitle } from '@/utils/group-booking-title';
import type { GroupBookingLinkResponseDto } from '@/types';

const { t, locale } = useI18n();

const props = defineProps<{
  link: GroupBookingLinkResponseDto;
  isDeleting?: boolean;
}>();

const emit = defineEmits<{
  copy: [];
  edit: [];
  delete: [];
}>();

const deleteDialogOpen = ref(false);

const calendars = computed(() => [
  props.link.hostCalendarForm.calendar,
  ...props.link.participants,
]);

const title = computed(() =>
  resolveGroupBookingTitle(
    props.link,
    calendars.value.map((calendar) => calendar.name),
    locale.value,
  ),
);

const avatarItems = computed(() => calendars.value.map(toCalendarAvatarItem));

const bookingsLabel = computed(() => {
  const { bookingCount, lastBookedAt } = props.link;
  if (!bookingCount || !lastBookedAt) return t('groupBookingLinks.card.notBooked');
  return t(
    'groupBookingLinks.card.bookings',
    { count: bookingCount, time: formatRelativeTime(lastBookedAt) },
    bookingCount,
  );
});

const isUnavailable = computed(
  () =>
    !props.link.hostCalendarForm.isActive ||
    !props.link.hostCalendarForm.calendar.isActive ||
    props.link.participants.some((participant) => !participant.isActive),
);

function confirmDelete() {
  emit('delete');
  deleteDialogOpen.value = false;
}
</script>

<template>
  <Card
    class="border-primary/40 bg-primary/5 flex h-48 flex-col gap-0 overflow-hidden border-dashed p-4"
  >
    <div class="mb-3 flex items-start justify-between gap-3">
      <div class="min-w-0 flex-1">
        <CardTitle
          class="truncate text-base leading-tight"
          :title="title"
        >
          {{ title }}
        </CardTitle>
        <p class="text-muted-foreground mt-1 flex items-center gap-1 truncate text-xs">
          <FileText class="h-3 w-3 shrink-0" />
          <span class="truncate">{{ link.hostCalendarForm.formName }}</span>
        </p>
      </div>
      <Badge
        v-if="isUnavailable"
        variant="warning"
        class="shrink-0 text-xs"
      >
        {{ t('groupBookingLinks.card.unavailable') }}
      </Badge>
    </div>

    <CardDescription class="flex-1 space-y-1 overflow-hidden text-xs">
      <p
        v-if="link.description"
        class="line-clamp-1"
      >
        {{ link.description }}
      </p>
      <p>{{ bookingsLabel }}</p>
    </CardDescription>

    <CardFooter class="mt-auto w-full p-0">
      <div class="flex w-full items-center justify-between gap-2">
        <AvatarGroup
          :items="avatarItems"
          :max="5"
        />

        <div class="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            class="h-8"
            @click="emit('copy')"
          >
            <Copy class="h-3.5 w-3.5" />
            {{ t('groupBookingLinks.actions.copy') }}
          </Button>
          <template v-if="link.canManage">
            <Button
              variant="ghost"
              size="icon-sm"
              :title="t('common.actions.edit')"
              :aria-label="t('common.actions.edit')"
              @click="emit('edit')"
            >
              <Pencil class="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              class="text-destructive hover:text-destructive"
              :title="t('common.actions.delete')"
              :aria-label="t('common.actions.delete')"
              :disabled="isDeleting"
              @click="deleteDialogOpen = true"
            >
              <Loader2
                v-if="isDeleting"
                class="h-4 w-4 animate-spin"
              />
              <Trash2
                v-else
                class="h-4 w-4"
              />
            </Button>
          </template>
        </div>
      </div>
    </CardFooter>
  </Card>

  <AlertDialog v-model:open="deleteDialogOpen">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>
          {{ t('groupBookingLinks.deleteDialog.title') }}
        </AlertDialogTitle>
        <AlertDialogDescription>
          {{ t('groupBookingLinks.deleteDialog.description', { title }) }}
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>{{ t('common.actions.cancel') }}</AlertDialogCancel>
        <AlertDialogAction
          class="bg-destructive hover:bg-destructive/90 text-white"
          :disabled="isDeleting"
          @click="confirmDelete"
        >
          {{ t('common.actions.delete') }}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
