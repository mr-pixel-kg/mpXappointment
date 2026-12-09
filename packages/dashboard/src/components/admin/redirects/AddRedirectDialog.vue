<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import { Loader2 } from 'lucide-vue-next';
import type {
  CalendarFormResponseDto,
  CalendarResponseDto,
  CreateSlugRedirectDto,
  FormResponseDto,
} from '@/types';
import { calendarsApi } from '@/api/calendars.api';
import { calendarFormsApi } from '@/api/calendar-forms.api';
import { formsApi } from '@/api/forms.api';
import { getApiErrorMessage } from '@/utils/error';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from '@/components/ui/input-group';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

type RedirectKind = 'organization' | 'calendar' | 'bookingForm' | 'form';

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const props = defineProps<{
  open: boolean;
  organizationId: string;
  organizationSlug: string;
  calendar?: { id: string; slug: string } | null;
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  submit: [payload: CreateSlugRedirectDto];
}>();

const { t } = useI18n();

const kind = ref<RedirectKind>('calendar');
const calendars = ref<CalendarResponseDto[]>([]);
const calendarForms = ref<CalendarFormResponseDto[]>([]);
const forms = ref<FormResponseDto[]>([]);
const selectedCalendarId = ref<string>('');
const selectedCalendarFormId = ref<string>('');
const selectedFormId = ref<string>('');
const sourceSlug = ref('');
const slugTouched = ref(false);

const isCalendarFixed = computed(() => !!props.calendar);

const kinds = computed<RedirectKind[]>(() =>
  isCalendarFixed.value
    ? ['calendar', 'bookingForm']
    : ['organization', 'calendar', 'bookingForm', 'form'],
);

const needsCalendar = computed(() => kind.value === 'calendar' || kind.value === 'bookingForm');

const selectedCalendar = computed(() => {
  if (props.calendar) return props.calendar;
  return calendars.value.find((calendar) => calendar.id === selectedCalendarId.value) ?? null;
});

const selectedCalendarForm = computed(
  () => calendarForms.value.find((cf) => cf.id === selectedCalendarFormId.value) ?? null,
);

const selectedForm = computed(
  () => forms.value.find((form) => form.id === selectedFormId.value) ?? null,
);

const pathPrefix = computed(() => {
  const org = props.organizationSlug;
  switch (kind.value) {
    case 'organization':
      return '/';
    case 'calendar':
      return `/${org}/`;
    case 'bookingForm':
      return `/${org}/${selectedCalendar.value?.slug ?? '…'}/`;
    case 'form':
      return `/${org}/*/`;
  }
  return '/';
});

const targetLabel = computed(() => {
  const org = props.organizationSlug;
  switch (kind.value) {
    case 'organization':
      return `/${org}`;
    case 'calendar':
      return selectedCalendar.value ? `/${org}/${selectedCalendar.value.slug}` : '';
    case 'bookingForm':
      return selectedCalendar.value && selectedCalendarForm.value
        ? `/${org}/${selectedCalendar.value.slug}/${selectedCalendarForm.value.slug}`
        : '';
    case 'form':
      return selectedForm.value ? `/${org}/*/${selectedForm.value.slug}` : '';
  }
  return '';
});

const hasTarget = computed(() => {
  switch (kind.value) {
    case 'organization':
      return true;
    case 'calendar':
      return !!selectedCalendar.value;
    case 'bookingForm':
      return !!selectedCalendar.value && !!selectedCalendarForm.value;
    case 'form':
      return !!selectedForm.value;
  }
  return false;
});

const slugError = computed(() => {
  if (!slugTouched.value || !sourceSlug.value) return null;
  return SLUG_PATTERN.test(sourceSlug.value) ? null : t('admin.redirects.dialog.slugFormat');
});

const canSubmit = computed(
  () =>
    !props.isLoading &&
    hasTarget.value &&
    !!sourceSlug.value &&
    SLUG_PATTERN.test(sourceSlug.value),
);

async function loadCalendars() {
  try {
    const response = await calendarsApi.findAll(props.organizationId, { page: 1, limit: 250 });
    calendars.value = response.items;
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('errors.generic')));
  }
}

async function loadCalendarForms(calendarId: string) {
  try {
    const response = await calendarFormsApi.findAll(props.organizationId, calendarId, {
      page: 1,
      limit: 250,
    });
    calendarForms.value = response.items;
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('errors.generic')));
  }
}

async function loadForms() {
  try {
    const response = await formsApi.findAll(props.organizationId, { page: 1, limit: 250 });
    forms.value = response.items;
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('errors.generic')));
  }
}

function reset() {
  kind.value = 'calendar';
  selectedCalendarId.value = props.calendar?.id ?? '';
  selectedCalendarFormId.value = '';
  selectedFormId.value = '';
  calendars.value = [];
  calendarForms.value = [];
  forms.value = [];
  sourceSlug.value = '';
  slugTouched.value = false;
}

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    reset();
    if (props.calendar) {
      void loadCalendarForms(props.calendar.id);
    } else {
      void loadCalendars();
    }
  },
);

watch(kind, (value) => {
  if (value === 'form' && !forms.value.length) {
    void loadForms();
  }
});

watch(selectedCalendarId, (calendarId, previous) => {
  if (isCalendarFixed.value || calendarId === previous) return;
  selectedCalendarFormId.value = '';
  calendarForms.value = [];
  if (calendarId) {
    void loadCalendarForms(calendarId);
  }
});

function handleSlugInput(value: string | number) {
  slugTouched.value = true;
  sourceSlug.value = String(value)
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '');
}

function buildPayload(): CreateSlugRedirectDto {
  const base = { organizationId: props.organizationId, sourceSlug: sourceSlug.value };
  switch (kind.value) {
    case 'organization':
      return { ...base, segment: 'organization' };
    case 'calendar':
      return { ...base, segment: 'calendar', targetCalendarId: selectedCalendar.value?.id };
    case 'bookingForm':
      return {
        ...base,
        segment: 'booking_form',
        targetCalendarFormId: selectedCalendarForm.value?.id,
      };
    case 'form':
      return { ...base, segment: 'booking_form', targetFormId: selectedForm.value?.id };
  }
  return { ...base, segment: 'organization' };
}

function handleSubmit() {
  slugTouched.value = true;
  if (!canSubmit.value) return;
  emit('submit', buildPayload());
}
</script>

<template>
  <Dialog
    :open="props.open"
    @update:open="(value) => emit('update:open', value)"
  >
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{{ t('admin.redirects.dialog.title') }}</DialogTitle>
        <DialogDescription>{{ t('admin.redirects.dialog.description') }}</DialogDescription>
      </DialogHeader>

      <form @submit.prevent="handleSubmit">
        <FieldGroup class="gap-4 py-4">
          <Field>
            <FieldLabel>{{ t('admin.redirects.dialog.kind') }}</FieldLabel>
            <Select v-model="kind">
              <SelectTrigger class="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem
                    v-for="option in kinds"
                    :key="option"
                    :value="option"
                  >
                    {{ t(`admin.redirects.dialog.kinds.${option}`) }}
                  </SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>

          <Field v-if="needsCalendar && !isCalendarFixed">
            <FieldLabel>{{ t('admin.redirects.dialog.calendar') }}</FieldLabel>
            <Select v-model="selectedCalendarId">
              <SelectTrigger class="w-full">
                <SelectValue :placeholder="t('admin.redirects.dialog.selectCalendar')" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem
                    v-for="option in calendars"
                    :key="option.id"
                    :value="option.id"
                  >
                    {{ option.name }}
                  </SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>

          <Field v-if="kind === 'bookingForm'">
            <FieldLabel>{{ t('admin.redirects.dialog.bookingForm') }}</FieldLabel>
            <Select
              v-model="selectedCalendarFormId"
              :disabled="!selectedCalendar"
            >
              <SelectTrigger class="w-full">
                <SelectValue :placeholder="t('admin.redirects.dialog.selectBookingForm')" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem
                    v-for="calendarForm in calendarForms"
                    :key="calendarForm.id"
                    :value="calendarForm.id"
                  >
                    {{ calendarForm.form?.name ?? calendarForm.slug }}
                  </SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>

          <Field v-if="kind === 'form'">
            <FieldLabel>{{ t('admin.redirects.dialog.form') }}</FieldLabel>
            <Select v-model="selectedFormId">
              <SelectTrigger class="w-full">
                <SelectValue :placeholder="t('admin.redirects.dialog.selectForm')" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem
                    v-for="form in forms"
                    :key="form.id"
                    :value="form.id"
                  >
                    {{ form.name }}
                  </SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>

          <Field :data-invalid="!!slugError || undefined">
            <FieldLabel for="redirect-source-slug">
              {{ t('admin.redirects.dialog.slug') }}
            </FieldLabel>
            <InputGroup class="has-[>[data-align=inline-start]]:[&>input]:pl-0">
              <InputGroupAddon class="max-w-2/3 shrink-0 pr-0">
                <InputGroupText
                  class="block truncate font-mono"
                  :title="pathPrefix"
                >
                  {{ pathPrefix }}
                </InputGroupText>
              </InputGroupAddon>
              <InputGroupInput
                id="redirect-source-slug"
                :model-value="sourceSlug"
                :aria-invalid="!!slugError"
                :disabled="props.isLoading"
                class="min-w-0 font-mono"
                autocomplete="off"
                @update:model-value="handleSlugInput"
              />
            </InputGroup>
            <FieldError v-if="slugError">
              {{ slugError }}
            </FieldError>
            <FieldDescription
              v-else-if="hasTarget"
              class="truncate"
            >
              {{ t('admin.redirects.dialog.leadsTo', { target: targetLabel }) }}
            </FieldDescription>
          </Field>
        </FieldGroup>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            @click="emit('update:open', false)"
          >
            {{ t('common.actions.cancel') }}
          </Button>
          <Button
            type="submit"
            :disabled="!canSubmit"
          >
            <Loader2
              v-if="props.isLoading"
              class="animate-spin"
            />
            {{ t('admin.redirects.dialog.submit') }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
