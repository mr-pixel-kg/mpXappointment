<script setup lang="ts">
import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { AppointmentStatusBadge } from '@/components/calendars/settings';
import {
  formatAllDayAppointmentRange,
  getAttendeeDisplayName,
  isAllDayAppointment,
} from '@/composables/useCalendarAppointments';
import {
  User,
  Mail,
  Phone,
  Calendar,
  Loader2,
  Ban,
  Users,
  Building2,
  Globe,
  MapPin,
} from 'lucide-vue-next';
import { AppointmentGroupRole, AppointmentStatus, type AppointmentResponseDto } from '@/types';
import { useCalendarPermissions } from '@/composables/useCalendarPermissions';

const { canEditCalendar } = useCalendarPermissions();

const props = defineProps<{
  open: boolean;
  appointment: AppointmentResponseDto | null;
  isConfirming: boolean;
  isCancelling: boolean;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  confirm: [];
  cancel: [reason?: string];
}>();

const { t } = useI18n();

const cancelDialogOpen = ref(false);
const cancellationReason = ref('');

const attendeeName = computed(() => {
  if (!props.appointment?.attendeeInfo) return null;
  const name = getAttendeeDisplayName(props.appointment.attendeeInfo, '');
  if (name && name !== props.appointment.attendeeInfo.email) {
    const salutation = props.appointment.attendeeInfo.salutation;
    return salutation ? `${salutation} ${name}` : name;
  }
  return null;
});

const attendeeCompany = computed(() => {
  const info = props.appointment?.attendeeInfo;
  if (!info) return null;
  return [info.jobTitle, info.company].filter(Boolean).join(', ') || null;
});

const attendeeWebsite = computed(() => props.appointment?.attendeeInfo?.website ?? null);

const attendeeWebsiteHref = computed(() => {
  const website = attendeeWebsite.value;
  if (!website) return null;
  return /^https?:\/\//i.test(website) ? website : `https://${website}`;
});

const attendeeAddress = computed(() => {
  const info = props.appointment?.attendeeInfo;
  if (!info) return null;
  const cityLine = [info.postalCode, info.city].filter(Boolean).join(' ');
  return [info.street, cityLine, info.country].filter(Boolean).join(', ') || null;
});

const attendeeEmail = computed(() => props.appointment?.attendeeInfo?.email ?? null);
const attendeePhone = computed(() => props.appointment?.attendeeInfo?.phone ?? null);

const formattedDateTime = computed(() => {
  if (!props.appointment) return '';

  if (isAllDayAppointment(props.appointment)) {
    const range = formatAllDayAppointmentRange(
      props.appointment.startDate as string,
      props.appointment.endDate as string,
    );
    return `${range} (${t('calendars.settings.appointments.details.allDay')})`;
  }

  const start = new Date(props.appointment.start);
  const end = new Date(props.appointment.end);
  const dateStr = start.toLocaleDateString(undefined, { dateStyle: 'medium' });
  const startTimeStr = start.toLocaleTimeString(undefined, { timeStyle: 'short' });
  const endTimeStr = end.toLocaleTimeString(undefined, { timeStyle: 'short' });
  return `${dateStr}, ${startTimeStr} - ${endTimeStr}`;
});

const formattedCreatedAt = computed(() => {
  if (!props.appointment) return '';
  return new Date(props.appointment.createdAt).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
});

const formattedConfirmedAt = computed(() => {
  if (!props.appointment?.confirmedAt) return null;
  return new Date(props.appointment.confirmedAt).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
});

const formattedCancelledAt = computed(() => {
  if (!props.appointment?.cancelledAt) return null;
  return new Date(props.appointment.cancelledAt).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
});

const isPending = computed(() => props.appointment?.status === AppointmentStatus.PENDING);
const isCancelled = computed(() => props.appointment?.status === AppointmentStatus.CANCELLED);
const group = computed(() => props.appointment?.group ?? null);
const canConfirmGroup = computed(
  () => !group.value || group.value.role === AppointmentGroupRole.HOST,
);
const groupMembers = computed(() =>
  [...(group.value?.members ?? [])].sort((a, b) => {
    const aHost = a.role === AppointmentGroupRole.HOST ? 0 : 1;
    const bHost = b.role === AppointmentGroupRole.HOST ? 0 : 1;
    return aHost - bHost;
  }),
);
const canConfirm = computed(
  () => canEditCalendar.value && isPending.value && !props.isConfirming && canConfirmGroup.value,
);
const canCancel = computed(
  () => canEditCalendar.value && !isCancelled.value && !props.isCancelling,
);
const cancelActionLabel = computed(() =>
  group.value
    ? t('calendars.settings.appointments.group.cancelAction')
    : t('calendars.settings.appointments.actions.cancel'),
);

function openCancelDialog() {
  cancellationReason.value = '';
  cancelDialogOpen.value = true;
}

function handleCancelConfirm() {
  emit('cancel', cancellationReason.value || undefined);
  cancelDialogOpen.value = false;
}
</script>

<template>
  <Sheet
    :open="open"
    @update:open="(value) => emit('update:open', value)"
  >
    <SheetContent
      side="right"
      class="flex flex-col overflow-y-auto sm:max-w-md"
    >
      <SheetHeader>
        <SheetTitle>{{ t('calendars.settings.appointments.details.title') }}</SheetTitle>
        <SheetDescription
          v-if="appointment"
          as="div"
        >
          <div class="flex flex-wrap items-center gap-2">
            <AppointmentStatusBadge :status="appointment.status" />
            <Badge
              v-if="group"
              variant="outline"
              class="border-primary/40 text-primary"
            >
              <Users />
              {{ t('calendars.settings.appointments.group.badge') }}
            </Badge>
          </div>
        </SheetDescription>
      </SheetHeader>

      <div
        v-if="appointment"
        class="flex-1 space-y-6 px-4"
      >
        <div class="space-y-4">
          <h4 class="text-sm font-medium">
            {{ t('calendars.settings.appointments.details.attendee') }}
          </h4>

          <div
            v-if="
              attendeeName ||
                attendeeEmail ||
                attendeePhone ||
                attendeeCompany ||
                attendeeWebsite ||
                attendeeAddress
            "
            class="space-y-3"
          >
            <div
              v-if="attendeeName"
              class="flex items-center gap-3"
            >
              <User class="text-muted-foreground h-4 w-4 shrink-0" />
              <span class="text-sm">{{ attendeeName }}</span>
            </div>

            <div
              v-if="attendeeEmail"
              class="flex items-center gap-3"
            >
              <Mail class="text-muted-foreground h-4 w-4 shrink-0" />
              <a
                :href="`mailto:${attendeeEmail}`"
                class="text-primary text-sm hover:underline"
              >
                {{ attendeeEmail }}
              </a>
            </div>

            <div
              v-if="attendeePhone"
              class="flex items-center gap-3"
            >
              <Phone class="text-muted-foreground h-4 w-4 shrink-0" />
              <a
                :href="`tel:${attendeePhone}`"
                class="text-primary text-sm hover:underline"
              >
                {{ attendeePhone }}
              </a>
            </div>

            <div
              v-if="attendeeCompany"
              class="flex items-center gap-3"
            >
              <Building2 class="text-muted-foreground h-4 w-4 shrink-0" />
              <span class="text-sm">{{ attendeeCompany }}</span>
            </div>

            <div
              v-if="attendeeWebsite && attendeeWebsiteHref"
              class="flex items-center gap-3"
            >
              <Globe class="text-muted-foreground h-4 w-4 shrink-0" />
              <a
                :href="attendeeWebsiteHref"
                target="_blank"
                rel="noopener noreferrer"
                class="text-primary text-sm break-all hover:underline"
              >
                {{ attendeeWebsite }}
              </a>
            </div>

            <div
              v-if="attendeeAddress"
              class="flex items-start gap-3"
            >
              <MapPin class="text-muted-foreground mt-0.5 h-4 w-4 shrink-0" />
              <span class="text-sm">{{ attendeeAddress }}</span>
            </div>
          </div>

          <p
            v-else
            class="text-muted-foreground text-sm"
          >
            {{ t('calendars.settings.appointments.details.noAttendee') }}
          </p>
        </div>

        <Separator />

        <div class="space-y-4">
          <h4 class="text-sm font-medium">
            {{ t('calendars.settings.appointments.details.dateTime') }}
          </h4>
          <div class="flex items-center gap-3">
            <Calendar class="text-muted-foreground h-4 w-4 shrink-0" />
            <span class="text-sm">{{ formattedDateTime }}</span>
          </div>
        </div>

        <template v-if="group">
          <Separator />
          <div class="space-y-3">
            <div class="space-y-1">
              <h4 class="text-sm font-medium">
                {{ t('calendars.settings.appointments.group.membersTitle') }}
              </h4>
              <p
                v-if="group.title"
                class="text-muted-foreground text-sm"
              >
                {{ group.title }}
              </p>
            </div>
            <ul class="space-y-2">
              <li
                v-for="member in groupMembers"
                :key="member.appointmentId"
                class="flex items-center justify-between gap-3 rounded-md border px-3 py-2"
                :class="member.appointmentId === appointment.id ? 'bg-muted/50' : ''"
              >
                <div class="flex min-w-0 items-center gap-2">
                  <span class="truncate text-sm">{{ member.calendarName }}</span>
                  <Badge
                    v-if="member.role === AppointmentGroupRole.HOST"
                    variant="secondary"
                    class="shrink-0"
                  >
                    {{ t('calendars.settings.appointments.group.host') }}
                  </Badge>
                </div>
                <AppointmentStatusBadge :status="member.status" />
              </li>
            </ul>
            <p
              v-if="group.role === AppointmentGroupRole.PARTICIPANT && isPending"
              class="text-muted-foreground text-xs"
            >
              {{ t('calendars.settings.appointments.group.confirmByHost') }}
            </p>
          </div>
        </template>

        <Separator />

        <div class="space-y-3">
          <div class="flex items-center justify-between">
            <span class="text-muted-foreground text-sm">
              {{ t('calendars.settings.appointments.details.createdAt') }}
            </span>
            <span class="text-sm">{{ formattedCreatedAt }}</span>
          </div>

          <div
            v-if="formattedConfirmedAt"
            class="flex items-center justify-between"
          >
            <span class="text-muted-foreground text-sm">
              {{ t('calendars.settings.appointments.details.confirmedAt') }}
            </span>
            <span class="text-sm">{{ formattedConfirmedAt }}</span>
          </div>

          <div
            v-if="formattedCancelledAt"
            class="flex items-center justify-between"
          >
            <span class="text-muted-foreground text-sm">
              {{ t('calendars.settings.appointments.details.cancelledAt') }}
            </span>
            <span class="text-sm">{{ formattedCancelledAt }}</span>
          </div>
        </div>

        <template v-if="isCancelled && appointment.cancellationReason">
          <Separator />
          <div class="space-y-2">
            <h4 class="text-sm font-medium">
              {{ t('calendars.settings.appointments.details.cancellationReason') }}
            </h4>
            <div class="bg-muted/50 flex items-start gap-3 rounded-md p-3">
              <Ban class="text-muted-foreground mt-0.5 h-4 w-4 shrink-0" />
              <p class="text-muted-foreground text-sm">
                {{ appointment.cancellationReason }}
              </p>
            </div>
          </div>
        </template>
      </div>

      <SheetFooter class="flex-col gap-2 sm:flex-col">
        <Button
          v-if="canConfirm"
          class="w-full"
          :disabled="isConfirming"
          @click="emit('confirm')"
        >
          <Loader2
            v-if="isConfirming"
            class="mr-2 h-4 w-4 animate-spin"
          />
          {{
            isConfirming
              ? t('common.status.processing')
              : t('calendars.settings.appointments.actions.confirm')
          }}
        </Button>

        <Button
          v-if="canCancel"
          variant="destructive"
          class="w-full"
          :disabled="isCancelling"
          @click="openCancelDialog"
        >
          {{ cancelActionLabel }}
        </Button>
      </SheetFooter>
    </SheetContent>
  </Sheet>

  <AlertDialog v-model:open="cancelDialogOpen">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>
          {{
            group
              ? t('calendars.settings.appointments.group.cancelDialogTitle')
              : t('calendars.settings.appointments.cancelDialog.title')
          }}
        </AlertDialogTitle>
        <AlertDialogDescription>
          {{
            group
              ? t('calendars.settings.appointments.group.cancelDialogDescription', {
                count: group.members.length,
              })
              : t('calendars.settings.appointments.cancelDialog.description')
          }}
        </AlertDialogDescription>
      </AlertDialogHeader>

      <div class="space-y-2 py-4">
        <Label for="cancellation-reason">
          {{ t('calendars.settings.appointments.cancelDialog.reasonLabel') }}
        </Label>
        <Textarea
          id="cancellation-reason"
          v-model="cancellationReason"
          :placeholder="t('calendars.settings.appointments.cancelDialog.reasonPlaceholder')"
          rows="3"
        />
      </div>

      <AlertDialogFooter>
        <AlertDialogCancel>{{ t('common.actions.cancel') }}</AlertDialogCancel>
        <AlertDialogAction
          class="bg-destructive hover:bg-destructive/90 text-white"
          :disabled="isCancelling"
          @click="handleCancelConfirm"
        >
          {{
            isCancelling ? t('common.status.processing') : cancelActionLabel
          }}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
