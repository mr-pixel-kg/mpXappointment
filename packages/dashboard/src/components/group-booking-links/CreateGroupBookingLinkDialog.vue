<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { storeToRefs } from 'pinia';
import { toast } from 'vue-sonner';
import { CalendarDays, Check, ChevronsUpDown, Copy, Eye, Loader2, Users, X } from 'lucide-vue-next';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Stepper,
  StepperIndicator,
  StepperItem,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from '@/components/ui/stepper';
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { calendarsApi } from '@/api/calendars.api';
import { calendarFormsApi } from '@/api/calendar-forms.api';
import { formsApi } from '@/api/forms.api';
import { usePermissions } from '@/composables/usePermissions';
import { useOrganizationStore } from '@/stores/organization.store';
import { getApiErrorMessage } from '@/utils/error';
import {
  FALLBACK_CALENDAR_COLOR,
  getCalendarInitials,
  toCalendarAvatarItem,
} from '@/utils/calendar-avatar';
import { formatCalendarNameList } from '@/utils/group-booking-title';
import {
  CalendarRole,
  FormStepType,
  GroupBookingTitleMode,
  MAX_GROUP_PARTICIPANTS,
  TemplateStepType,
  type CalendarFormResponseDto,
  type CalendarResponseDto,
  type CreateGroupBookingLinkDto,
  type FormSchema,
  type GroupBookingLinkCalendarDto,
  type GroupBookingLinkResponseDto,
} from '@/types';

const CUSTOM_TITLE_MAX_LENGTH = 200;
const DESCRIPTION_MAX_LENGTH = 500;

interface FormOption {
  id: string;
  name: string;
  isTimed: boolean | null;
}

const { t, locale } = useI18n();

const props = defineProps<{
  open: boolean;
  link?: GroupBookingLinkResponseDto | null;
  loading?: boolean;
  createdLink?: GroupBookingLinkResponseDto | null;
  createdUrl?: string | null;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  submit: [data: CreateGroupBookingLinkDto];
  copy: [link: GroupBookingLinkResponseDto];
}>();

const organizationStore = useOrganizationStore();
const { currentOrganizationId } = storeToRefs(organizationStore);
const { isOwner, isAdmin } = usePermissions();

const step = ref(1);
const hostCalendarId = ref('');
const hostCalendarFormId = ref('');
const participantIds = ref<string[]>([]);
const titleMode = ref<GroupBookingTitleMode>(GroupBookingTitleMode.AUTO);
const customTitle = ref('');
const description = ref('');
const showAvatars = ref(true);
const participantsOpen = ref(false);

const calendars = ref<CalendarResponseDto[]>([]);
const calendarsLoading = ref(false);
const forms = ref<CalendarFormResponseDto[]>([]);
const formsLoading = ref(false);
const formTimed = ref<Record<string, boolean>>({});
let latestFormsRequest = 0;

const isEdit = computed(() => !!props.link);
const showResult = computed(() => !isEdit.value && !!props.createdLink);

const steps = computed(() => [
  { step: 1, title: t('groupBookingLinks.dialog.steps.host'), icon: CalendarDays },
  { step: 2, title: t('groupBookingLinks.dialog.steps.participants'), icon: Users },
  { step: 3, title: t('groupBookingLinks.dialog.steps.display'), icon: Eye },
]);

function toOption(calendar: CalendarResponseDto): GroupBookingLinkCalendarDto {
  return {
    id: calendar.id,
    name: calendar.name,
    slug: calendar.slug,
    color: calendar.color ?? null,
    avatarUrl: calendar.avatar?.url ?? null,
    isActive: calendar.isActive,
  };
}

const canUseAnyHostCalendar = computed(() => isOwner.value || isAdmin.value);

const allCalendarOptions = computed<GroupBookingLinkCalendarDto[]>(() => {
  const options = new Map<string, GroupBookingLinkCalendarDto>();
  for (const calendar of calendars.value) options.set(calendar.id, toOption(calendar));
  if (props.link) {
    const host = props.link.hostCalendarForm.calendar;
    if (!options.has(host.id)) options.set(host.id, host);
    for (const participant of props.link.participants) {
      if (!options.has(participant.id)) options.set(participant.id, participant);
    }
  }
  return [...options.values()].sort((a, b) => a.name.localeCompare(b.name));
});

const hostCalendarOptions = computed(() => {
  const manageableIds = new Set(
    calendars.value
      .filter(
        (calendar) =>
          canUseAnyHostCalendar.value ||
          calendar.role === CalendarRole.OWNER ||
          calendar.role === CalendarRole.EDITOR,
      )
      .map((calendar) => calendar.id),
  );
  if (props.link) manageableIds.add(props.link.hostCalendarForm.calendar.id);
  return allCalendarOptions.value.filter((option) => manageableIds.has(option.id));
});

const participantOptions = computed(() =>
  allCalendarOptions.value.filter((option) => option.id !== hostCalendarId.value),
);

const calendarById = computed(
  () => new Map(allCalendarOptions.value.map((option) => [option.id, option])),
);

const hostCalendar = computed(() => calendarById.value.get(hostCalendarId.value) ?? null);

const selectedParticipants = computed(() =>
  participantIds.value
    .map((id) => calendarById.value.get(id))
    .filter((option): option is GroupBookingLinkCalendarDto => !!option),
);

const formOptions = computed<FormOption[]>(() => {
  const options: FormOption[] = forms.value.map((calendarForm) => ({
    id: calendarForm.id,
    name: calendarForm.form.name,
    isTimed: calendarForm.id in formTimed.value ? formTimed.value[calendarForm.id]! : null,
  }));
  const current = props.link?.hostCalendarForm;
  if (
    current &&
    current.calendar.id === hostCalendarId.value &&
    !options.some((option) => option.id === current.id)
  ) {
    options.push({ id: current.id, name: current.formName, isTimed: true });
  }
  return options;
});

const selectedFormIsUntimed = computed(
  () =>
    formOptions.value.find((option) => option.id === hostCalendarFormId.value)?.isTimed === false,
);

const participantLimitReached = computed(
  () => participantIds.value.length >= MAX_GROUP_PARTICIPANTS,
);

const participantsTriggerLabel = computed(() =>
  participantIds.value.length > 0
    ? t('groupBookingLinks.dialog.participants.selected', {
        count: participantIds.value.length,
        max: MAX_GROUP_PARTICIPANTS,
      })
    : t('groupBookingLinks.dialog.participants.placeholder'),
);

const customTitleTrimmed = computed(() => customTitle.value.trim());
const customTitleError = computed(() => {
  if (titleMode.value !== GroupBookingTitleMode.CUSTOM) return null;
  if (!customTitleTrimmed.value) return t('groupBookingLinks.dialog.display.customTitleRequired');
  if (customTitleTrimmed.value.length > CUSTOM_TITLE_MAX_LENGTH) {
    return t('validation.maxLength', { max: CUSTOM_TITLE_MAX_LENGTH });
  }
  return null;
});
const descriptionError = computed(() =>
  description.value.trim().length > DESCRIPTION_MAX_LENGTH
    ? t('validation.maxLength', { max: DESCRIPTION_MAX_LENGTH })
    : null,
);

const isStepOneValid = computed(
  () => !!hostCalendarId.value && !!hostCalendarFormId.value && !selectedFormIsUntimed.value,
);
const isStepTwoValid = computed(
  () => participantIds.value.length > 0 && participantIds.value.length <= MAX_GROUP_PARTICIPANTS,
);
const isStepThreeValid = computed(() => !customTitleError.value && !descriptionError.value);

const canProceed = computed(() => {
  if (step.value === 1) return isStepOneValid.value;
  if (step.value === 2) return isStepTwoValid.value;
  return isStepOneValid.value && isStepTwoValid.value && isStepThreeValid.value;
});

const previewCalendars = computed(() =>
  [hostCalendar.value, ...selectedParticipants.value].filter(
    (option): option is GroupBookingLinkCalendarDto => !!option,
  ),
);

const previewTitle = computed(() => {
  if (titleMode.value === GroupBookingTitleMode.CUSTOM && customTitleTrimmed.value) {
    return customTitleTrimmed.value;
  }
  const names = formatCalendarNameList(
    previewCalendars.value.map((option) => option.name),
    locale.value,
  );
  return t('groupBookingLinks.dialog.display.autoTitlePreview', { names });
});

const previewAvatars = computed(() => previewCalendars.value.map(toCalendarAvatarItem));

async function loadCalendars() {
  const organizationId = currentOrganizationId.value;
  if (!organizationId) return;
  calendarsLoading.value = true;
  try {
    const response = await calendarsApi.findAll(organizationId, {
      page: 1,
      limit: 250,
      isActive: true,
    });
    calendars.value = response.items;
  } catch (error) {
    toast.error(
      getApiErrorMessage(error, t('groupBookingLinks.dialog.messages.calendarsLoadError')),
    );
  } finally {
    calendarsLoading.value = false;
  }
}

function isTimedSchema(schema: FormSchema | null | undefined): boolean {
  const templateSteps = (schema?.steps ?? []).filter(
    (formStep) => formStep.type === FormStepType.TEMPLATE,
  );
  const hasDateTime = templateSteps.some(
    (formStep) => formStep.templateType === TemplateStepType.DATE_TIME_SELECT,
  );
  const hasDateRange = templateSteps.some(
    (formStep) => formStep.templateType === TemplateStepType.DATE_RANGE_SELECT,
  );
  return hasDateTime && !hasDateRange;
}

async function loadForms(calendarId: string) {
  const organizationId = currentOrganizationId.value;
  const request = ++latestFormsRequest;
  forms.value = [];
  formTimed.value = {};
  if (!organizationId || !calendarId) return;

  formsLoading.value = true;
  try {
    const response = await calendarFormsApi.findAll(organizationId, calendarId, {
      page: 1,
      limit: 250,
      isActive: true,
    });
    if (request !== latestFormsRequest) return;
    forms.value = response.items;

    const results = await Promise.allSettled(
      response.items.map((calendarForm) =>
        formsApi.getSchema(organizationId, calendarForm.form.id),
      ),
    );
    if (request !== latestFormsRequest) return;

    const timed: Record<string, boolean> = {};
    results.forEach((result, index) => {
      const calendarForm = response.items[index];
      if (!calendarForm || result.status !== 'fulfilled') return;
      timed[calendarForm.id] = isTimedSchema(result.value.schema as FormSchema | null);
    });
    formTimed.value = timed;
  } catch (error) {
    if (request === latestFormsRequest) {
      toast.error(getApiErrorMessage(error, t('groupBookingLinks.dialog.messages.formsLoadError')));
    }
  } finally {
    if (request === latestFormsRequest) formsLoading.value = false;
  }
}

function resetState() {
  step.value = 1;
  participantsOpen.value = false;
  const link = props.link;
  if (link) {
    hostCalendarId.value = link.hostCalendarForm.calendar.id;
    hostCalendarFormId.value = link.hostCalendarForm.id;
    participantIds.value = link.participants.map((participant) => participant.id);
    titleMode.value = link.titleMode;
    customTitle.value = link.customTitle ?? '';
    description.value = link.description ?? '';
    showAvatars.value = link.showAvatars;
  } else {
    hostCalendarId.value = '';
    hostCalendarFormId.value = '';
    participantIds.value = [];
    titleMode.value = GroupBookingTitleMode.AUTO;
    customTitle.value = '';
    description.value = '';
    showAvatars.value = true;
  }
}

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    resetState();
    void loadCalendars();
    void loadForms(hostCalendarId.value);
  },
  { immediate: true },
);

function handleHostCalendarChange(value: unknown) {
  const calendarId = typeof value === 'string' ? value : '';
  if (calendarId === hostCalendarId.value) return;
  hostCalendarId.value = calendarId;
  hostCalendarFormId.value = '';
  participantIds.value = participantIds.value.filter((id) => id !== calendarId);
  void loadForms(calendarId);
}

function handleFormChange(value: unknown) {
  hostCalendarFormId.value = typeof value === 'string' ? value : '';
}

function handleParticipantsChange(value: unknown) {
  const ids = (Array.isArray(value) ? value : []).filter(
    (id): id is string => typeof id === 'string' && id !== hostCalendarId.value,
  );
  participantIds.value = ids.slice(0, MAX_GROUP_PARTICIPANTS);
}

function removeParticipant(id: string) {
  participantIds.value = participantIds.value.filter((participantId) => participantId !== id);
}

function handleTitleModeChange(value: unknown) {
  titleMode.value =
    value === GroupBookingTitleMode.CUSTOM
      ? GroupBookingTitleMode.CUSTOM
      : GroupBookingTitleMode.AUTO;
}

function handleStepChange(value: number | undefined) {
  if (value && value < step.value) step.value = value;
}

function next() {
  if (!canProceed.value || step.value >= 3) return;
  step.value += 1;
}

function back() {
  if (step.value > 1) step.value -= 1;
}

function close() {
  emit('update:open', false);
}

function submit() {
  if (!canProceed.value || step.value !== 3 || props.loading) return;
  const trimmedDescription = description.value.trim();
  emit('submit', {
    hostCalendarFormId: hostCalendarFormId.value,
    participantCalendarIds: [...participantIds.value],
    titleMode: titleMode.value,
    customTitle: customTitleTrimmed.value || null,
    description: trimmedDescription || null,
    showAvatars: showAvatars.value,
  });
}
</script>

<template>
  <Dialog
    :open="props.open"
    @update:open="(value: boolean) => emit('update:open', value)"
  >
    <DialogContent class="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
      <DialogHeader>
        <DialogTitle>
          {{
            showResult
              ? t('groupBookingLinks.dialog.result.title')
              : isEdit
                ? t('groupBookingLinks.dialog.editTitle')
                : t('groupBookingLinks.dialog.createTitle')
          }}
        </DialogTitle>
        <DialogDescription>
          {{
            showResult
              ? t('groupBookingLinks.dialog.result.description')
              : t('groupBookingLinks.dialog.description')
          }}
        </DialogDescription>
      </DialogHeader>

      <div
        v-if="showResult && props.createdLink"
        class="space-y-4"
      >
        <div
          v-if="props.createdUrl"
          class="flex items-center gap-2"
        >
          <Input
            :model-value="props.createdUrl"
            :aria-label="t('groupBookingLinks.dialog.result.linkLabel')"
            readonly
            class="min-w-0 flex-1"
          />
          <Button
            variant="outline"
            @click="emit('copy', props.createdLink)"
          >
            <Copy class="h-4 w-4" />
            {{ t('groupBookingLinks.actions.copy') }}
          </Button>
        </div>
        <p
          v-else
          class="text-muted-foreground text-sm"
        >
          {{ t('groupBookingLinks.messages.noInstances') }}
        </p>
        <DialogFooter>
          <Button @click="close">
            {{ t('common.actions.close') }}
          </Button>
        </DialogFooter>
      </div>

      <template v-else>
        <Stepper
          :model-value="step"
          class="flex w-full items-start gap-2"
          @update:model-value="handleStepChange"
        >
          <StepperItem
            v-for="item in steps"
            :key="item.step"
            :step="item.step"
            class="relative flex w-full flex-col items-center justify-center"
          >
            <StepperTrigger :disabled="item.step > step">
              <StepperIndicator>
                <Check
                  v-if="step > item.step"
                  class="h-4 w-4"
                />
                <component
                  :is="item.icon"
                  v-else
                  class="h-4 w-4"
                />
              </StepperIndicator>
            </StepperTrigger>
            <StepperSeparator
              v-if="item.step !== steps.length"
              class="bg-muted group-data-[state=completed]:bg-primary absolute top-5 right-[calc(-50%+10px)] left-[calc(50%+20px)] block h-0.5 shrink-0 rounded-full"
            />
            <StepperTitle class="text-center">
              {{ item.title }}
            </StepperTitle>
          </StepperItem>
        </Stepper>

        <div
          v-if="step === 1"
          class="space-y-4"
        >
          <Field>
            <FieldLabel for="group-link-host-calendar">
              {{ t('groupBookingLinks.dialog.host.calendarLabel') }}
            </FieldLabel>
            <Select
              :model-value="hostCalendarId"
              :disabled="calendarsLoading || props.loading"
              @update:model-value="handleHostCalendarChange"
            >
              <SelectTrigger
                id="group-link-host-calendar"
                class="w-full"
              >
                <SelectValue :placeholder="t('groupBookingLinks.dialog.host.calendarPlaceholder')" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem
                  v-for="option in hostCalendarOptions"
                  :key="option.id"
                  :value="option.id"
                >
                  {{ option.name }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FieldDescription>
              {{ t('groupBookingLinks.dialog.host.calendarDescription') }}
            </FieldDescription>
            <p
              v-if="!calendarsLoading && hostCalendarOptions.length === 0"
              class="text-muted-foreground text-sm"
            >
              {{ t('groupBookingLinks.dialog.host.noCalendars') }}
            </p>
          </Field>

          <Field :data-invalid="selectedFormIsUntimed">
            <FieldLabel for="group-link-host-form">
              {{ t('groupBookingLinks.dialog.host.formLabel') }}
            </FieldLabel>
            <Select
              :model-value="hostCalendarFormId"
              :disabled="!hostCalendarId || formsLoading || props.loading"
              @update:model-value="handleFormChange"
            >
              <SelectTrigger
                id="group-link-host-form"
                class="w-full"
              >
                <Loader2
                  v-if="formsLoading"
                  class="h-4 w-4 animate-spin"
                />
                <SelectValue :placeholder="t('groupBookingLinks.dialog.host.formPlaceholder')" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem
                  v-for="option in formOptions"
                  :key="option.id"
                  :value="option.id"
                  :disabled="option.isTimed === false"
                >
                  {{ option.name }}
                  <span
                    v-if="option.isTimed === false"
                    class="text-muted-foreground ml-1 text-xs"
                  >
                    ({{ t('groupBookingLinks.dialog.host.formUntimed') }})
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
            <p
              v-if="hostCalendarId && !formsLoading && formOptions.length === 0"
              class="text-muted-foreground text-sm"
            >
              {{ t('groupBookingLinks.dialog.host.noForms') }}
            </p>
            <FieldError
              v-if="selectedFormIsUntimed"
              :errors="[t('groupBookingLinks.dialog.host.formUntimedError')]"
            />
          </Field>
        </div>

        <div
          v-else-if="step === 2"
          class="space-y-4"
        >
          <Field>
            <FieldLabel>
              {{ t('groupBookingLinks.dialog.participants.label') }}
            </FieldLabel>
            <Popover v-model:open="participantsOpen">
              <PopoverTrigger as-child>
                <Button
                  variant="outline"
                  role="combobox"
                  :aria-expanded="participantsOpen"
                  :disabled="calendarsLoading || props.loading"
                  class="w-full justify-between"
                >
                  <span class="flex items-center gap-2 truncate">
                    <Users class="h-4 w-4 shrink-0 opacity-50" />
                    <span class="truncate">{{ participantsTriggerLabel }}</span>
                  </span>
                  <ChevronsUpDown class="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                class="w-full p-0 sm:w-80"
                align="start"
              >
                <Command
                  multiple
                  :model-value="participantIds"
                  @update:model-value="handleParticipantsChange"
                >
                  <CommandInput
                    :placeholder="t('groupBookingLinks.dialog.participants.searchPlaceholder')"
                  />
                  <CommandList class="max-h-60">
                    <CommandEmpty>{{ t('common.labels.noResults') }}</CommandEmpty>
                    <CommandGroup>
                      <CommandItem
                        v-for="option in participantOptions"
                        :key="option.id"
                        :value="option.id"
                        :disabled="participantLimitReached && !participantIds.includes(option.id)"
                        class="gap-2"
                      >
                        <Check
                          class="h-4 w-4 shrink-0"
                          :class="participantIds.includes(option.id) ? 'opacity-100' : 'opacity-0'"
                        />
                        <Avatar class="h-8 w-8 rounded-md">
                          <AvatarImage
                            v-if="option.avatarUrl"
                            :src="option.avatarUrl"
                          />
                          <AvatarFallback
                            class="rounded-md text-xs text-white"
                            :style="{ backgroundColor: option.color || FALLBACK_CALENDAR_COLOR }"
                          >
                            {{ getCalendarInitials(option.name) }}
                          </AvatarFallback>
                        </Avatar>
                        <div class="min-w-0 flex-1">
                          <p class="truncate text-sm font-medium">
                            {{ option.name }}
                          </p>
                          <p class="text-muted-foreground truncate text-xs">
                            {{ option.slug }}
                          </p>
                        </div>
                      </CommandItem>
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>

            <div
              v-if="selectedParticipants.length > 0"
              class="mt-2 flex flex-wrap gap-1.5"
            >
              <Badge
                v-for="participant in selectedParticipants"
                :key="participant.id"
                :variant="participant.isActive ? 'secondary' : 'warning'"
                as="button"
                type="button"
                class="cursor-pointer gap-1"
                :title="
                  participant.isActive ? undefined : t('groupBookingLinks.dialog.participants.inactive')
                "
                @click="removeParticipant(participant.id)"
              >
                {{ participant.name }}
                <X class="h-3 w-3" />
              </Badge>
            </div>

            <FieldDescription>
              {{ t('groupBookingLinks.dialog.participants.description') }}
            </FieldDescription>
          </Field>
        </div>

        <div
          v-else
          class="space-y-4"
        >
          <Field>
            <FieldLabel>{{ t('groupBookingLinks.dialog.display.titleLabel') }}</FieldLabel>
            <RadioGroup
              :model-value="titleMode"
              class="grid gap-2 sm:grid-cols-2"
              :disabled="props.loading"
              @update:model-value="handleTitleModeChange"
            >
              <div class="flex items-center gap-2">
                <RadioGroupItem
                  id="group-link-title-auto"
                  :value="GroupBookingTitleMode.AUTO"
                />
                <Label for="group-link-title-auto">
                  {{ t('groupBookingLinks.dialog.display.titleAuto') }}
                </Label>
              </div>
              <div class="flex items-center gap-2">
                <RadioGroupItem
                  id="group-link-title-custom"
                  :value="GroupBookingTitleMode.CUSTOM"
                />
                <Label for="group-link-title-custom">
                  {{ t('groupBookingLinks.dialog.display.titleCustom') }}
                </Label>
              </div>
            </RadioGroup>
            <template v-if="titleMode === GroupBookingTitleMode.CUSTOM">
              <Input
                v-model="customTitle"
                :aria-label="t('groupBookingLinks.dialog.display.titleCustom')"
                :aria-invalid="!!customTitleError"
                :maxlength="CUSTOM_TITLE_MAX_LENGTH"
                :disabled="props.loading"
                :placeholder="t('groupBookingLinks.dialog.display.customTitlePlaceholder')"
              />
              <FieldError
                v-if="customTitleError"
                :errors="[customTitleError]"
              />
            </template>
          </Field>

          <Field :data-invalid="!!descriptionError">
            <FieldLabel for="group-link-description">
              {{ t('groupBookingLinks.dialog.display.descriptionLabel') }}
            </FieldLabel>
            <Textarea
              id="group-link-description"
              v-model="description"
              rows="3"
              :maxlength="DESCRIPTION_MAX_LENGTH"
              :disabled="props.loading"
              :placeholder="t('groupBookingLinks.dialog.display.descriptionPlaceholder')"
            />
            <FieldError
              v-if="descriptionError"
              :errors="[descriptionError]"
            />
          </Field>

          <div class="flex items-center justify-between gap-4 rounded-md border p-3">
            <Label for="group-link-show-avatars">
              {{ t('groupBookingLinks.dialog.display.showAvatarsLabel') }}
            </Label>
            <Switch
              id="group-link-show-avatars"
              v-model:model-value="showAvatars"
              :disabled="props.loading"
            />
          </div>

          <div class="space-y-2">
            <p class="text-sm font-medium">
              {{ t('groupBookingLinks.dialog.display.previewLabel') }}
            </p>
            <div class="bg-muted/30 rounded-lg border p-6 text-center">
              <div
                v-if="showAvatars && previewAvatars.length > 0"
                class="mb-3 flex justify-center"
              >
                <AvatarGroup
                  :items="previewAvatars"
                  :max="6"
                  class="*:data-[slot=avatar]:border-background"
                  avatar-class="h-10 w-10"
                />
              </div>
              <p class="text-lg font-semibold break-words">
                {{ previewTitle }}
              </p>
              <p
                v-if="description.trim()"
                class="text-muted-foreground mt-1 text-sm break-words whitespace-pre-line"
              >
                {{ description.trim() }}
              </p>
            </div>
          </div>
        </div>

        <DialogFooter class="gap-2 sm:justify-between">
          <Button
            type="button"
            variant="outline"
            :disabled="props.loading"
            @click="step === 1 ? close() : back()"
          >
            {{ step === 1 ? t('common.actions.cancel') : t('common.actions.back') }}
          </Button>
          <Button
            v-if="step < 3"
            type="button"
            :disabled="!canProceed"
            @click="next"
          >
            {{ t('common.actions.next') }}
          </Button>
          <Button
            v-else
            type="button"
            :disabled="!canProceed || props.loading"
            @click="submit"
          >
            <Loader2
              v-if="props.loading"
              class="mr-2 h-4 w-4 animate-spin"
            />
            {{
              props.loading
                ? isEdit
                  ? t('common.status.saving')
                  : t('common.status.creating')
                : isEdit
                  ? t('common.actions.save')
                  : t('groupBookingLinks.dialog.createAction')
            }}
          </Button>
        </DialogFooter>
      </template>
    </DialogContent>
  </Dialog>
</template>
