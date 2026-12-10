<script setup lang="ts">
import {
  type FormField,
  type TemplateComponentProps,
  TemplateFieldId,
  computed,
  useI18n,
  useBooking,
} from '#imports';
import { Mail, Phone } from 'lucide-vue-next';

const props = defineProps<TemplateComponentProps>();

const emit = defineEmits<{
  'update:value': [fieldId: string, value: unknown];
}>();

const { t } = useI18n();

const booking = props.previewMode ? null : useBooking();

const firstNameField = computed(() =>
  props.step.fields?.find((f: FormField) => f.id === TemplateFieldId.FIRST_NAME),
);
const lastNameField = computed(() =>
  props.step.fields?.find((f: FormField) => f.id === TemplateFieldId.LAST_NAME),
);
const emailField = computed(() =>
  props.step.fields?.find((f: FormField) => f.id === TemplateFieldId.EMAIL),
);
const phoneField = computed(() =>
  props.step.fields?.find((f: FormField) => f.id === TemplateFieldId.PHONE),
);

const showPhone = computed(() => !!phoneField.value);

const firstNameLabel = computed(
  () => firstNameField.value?.label ?? t('forms.render.templates.contactInfo.firstNameLabel'),
);
const lastNameLabel = computed(
  () => lastNameField.value?.label ?? t('forms.render.templates.contactInfo.lastNameLabel'),
);
const emailLabel = computed(
  () => emailField.value?.label ?? t('forms.render.templates.contactInfo.emailLabel'),
);
const phoneLabel = computed(
  () => phoneField.value?.label ?? t('forms.render.templates.contactInfo.phoneLabel'),
);

const firstNamePlaceholder = computed(
  () =>
    firstNameField.value?.placeholder ??
    t('forms.render.templates.contactInfo.firstNamePlaceholder'),
);
const lastNamePlaceholder = computed(
  () =>
    lastNameField.value?.placeholder ?? t('forms.render.templates.contactInfo.lastNamePlaceholder'),
);
const emailPlaceholder = computed(
  () => emailField.value?.placeholder ?? t('forms.render.templates.contactInfo.emailPlaceholder'),
);
const phonePlaceholder = computed(
  () => phoneField.value?.placeholder ?? t('forms.render.templates.contactInfo.phonePlaceholder'),
);

const isFirstNameRequired = computed(() => firstNameField.value?.required !== false);
const isLastNameRequired = computed(() => lastNameField.value?.required !== false);
const isEmailRequired = computed(() => emailField.value?.required !== false);
const isPhoneRequired = computed(() => phoneField.value?.required === true);

function isLocked(fieldId: string): boolean {
  return booking?.isFieldLocked(fieldId) ?? false;
}

function fieldModel(fieldId: string) {
  return computed({
    get: () => (props.values[fieldId] as string) ?? '',
    set: (val: string) => emit('update:value', fieldId, val),
  });
}

const firstName = fieldModel(TemplateFieldId.FIRST_NAME);
const lastName = fieldModel(TemplateFieldId.LAST_NAME);
const email = fieldModel(TemplateFieldId.EMAIL);
const phone = fieldModel(TemplateFieldId.PHONE);

const EXTRA_PLACEHOLDER_KEYS: Record<string, string> = {
  [TemplateFieldId.SALUTATION]: 'salutationPlaceholder',
  [TemplateFieldId.COMPANY]: 'companyPlaceholder',
  [TemplateFieldId.JOB_TITLE]: 'jobTitlePlaceholder',
  [TemplateFieldId.WEBSITE]: 'websitePlaceholder',
  [TemplateFieldId.STREET]: 'streetPlaceholder',
  [TemplateFieldId.POSTAL_CODE]: 'postalCodePlaceholder',
  [TemplateFieldId.CITY]: 'cityPlaceholder',
  [TemplateFieldId.COUNTRY]: 'countryPlaceholder',
  [TemplateFieldId.NOTES]: 'notesPlaceholder',
};

function extraField(fieldId: string) {
  return computed<FormField | undefined>(() => {
    const field = props.step.fields?.find((f: FormField) => f.id === fieldId);
    if (!field) return undefined;
    const key = EXTRA_PLACEHOLDER_KEYS[fieldId];
    return {
      ...field,
      placeholder:
        field.placeholder ?? (key ? t(`forms.render.templates.contactInfo.${key}`) : undefined),
    };
  });
}

const salutationField = extraField(TemplateFieldId.SALUTATION);
const companyField = extraField(TemplateFieldId.COMPANY);
const jobTitleField = extraField(TemplateFieldId.JOB_TITLE);
const websiteField = extraField(TemplateFieldId.WEBSITE);
const streetField = extraField(TemplateFieldId.STREET);
const postalCodeField = extraField(TemplateFieldId.POSTAL_CODE);
const cityField = extraField(TemplateFieldId.CITY);
const countryField = extraField(TemplateFieldId.COUNTRY);
const notesField = extraField(TemplateFieldId.NOTES);

function updateExtra(fieldId: string, value: unknown) {
  emit('update:value', fieldId, value);
}
</script>

<template>
  <div class="space-y-6">
    <header class="text-center">
      <h2 class="text-2xl font-semibold">
        {{ step.title || t('forms.render.templates.contactInfo.title') }}
      </h2>
      <p v-if="step.description" class="text-muted-foreground">
        {{ step.description }}
      </p>
    </header>

    <div class="space-y-4 [&_label]:text-base [&_label]:font-medium">
      <div v-if="salutationField" class="sm:w-1/2 sm:pr-2">
        <FieldRenderer
          :field="salutationField"
          :model-value="values[salutationField.id]"
          :error="errors?.[salutationField.id]"
          :disabled="disabled || isLocked(salutationField.id)"
          @update:model-value="updateExtra(salutationField.id, $event)"
        />
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div class="space-y-2">
          <Label for="first_name" class="text-base font-medium">
            {{ firstNameLabel }}
            <span v-if="isFirstNameRequired" class="text-destructive">*</span>
          </Label>
          <Input
            id="first_name"
            v-model="firstName"
            type="text"
            :placeholder="firstNamePlaceholder"
            :disabled="disabled || isLocked(TemplateFieldId.FIRST_NAME)"
            :class="{ 'border-destructive': errors?.first_name }"
          />
          <p v-if="firstNameField?.description" class="text-muted-foreground text-sm">
            {{ firstNameField.description }}
          </p>
          <p v-if="errors?.first_name" class="text-destructive text-sm">
            {{ errors.first_name }}
          </p>
        </div>

        <div class="space-y-2">
          <Label for="last_name" class="text-base font-medium">
            {{ lastNameLabel }}
            <span v-if="isLastNameRequired" class="text-destructive">*</span>
          </Label>
          <Input
            id="last_name"
            v-model="lastName"
            type="text"
            :placeholder="lastNamePlaceholder"
            :disabled="disabled || isLocked(TemplateFieldId.LAST_NAME)"
            :class="{ 'border-destructive': errors?.last_name }"
          />
          <p v-if="lastNameField?.description" class="text-muted-foreground text-sm">
            {{ lastNameField.description }}
          </p>
          <p v-if="errors?.last_name" class="text-destructive text-sm">
            {{ errors.last_name }}
          </p>
        </div>
      </div>

      <div class="space-y-2">
        <Label for="email" class="flex items-center gap-2 text-base font-medium">
          <Mail class="text-muted-foreground h-4 w-4" aria-hidden="true" />
          {{ emailLabel }}
          <span v-if="isEmailRequired" class="text-destructive">*</span>
        </Label>
        <Input
          id="email"
          v-model="email"
          type="email"
          :placeholder="emailPlaceholder"
          :disabled="disabled || isLocked(TemplateFieldId.EMAIL)"
          :class="{ 'border-destructive': errors?.email }"
        />
        <p v-if="emailField?.description" class="text-muted-foreground text-sm">
          {{ emailField.description }}
        </p>
        <p v-if="errors?.email" class="text-destructive text-sm">
          {{ errors.email }}
        </p>
      </div>

      <div v-if="showPhone" class="space-y-2">
        <Label for="phone" class="flex items-center gap-2 text-base font-medium">
          <Phone class="text-muted-foreground h-4 w-4" aria-hidden="true" />
          {{ phoneLabel }}
          <span v-if="isPhoneRequired" class="text-destructive">*</span>
        </Label>
        <Input
          id="phone"
          v-model="phone"
          type="tel"
          :placeholder="phonePlaceholder"
          :disabled="disabled || isLocked(TemplateFieldId.PHONE)"
          :class="{ 'border-destructive': errors?.phone }"
        />
        <p v-if="phoneField?.description" class="text-muted-foreground text-sm">
          {{ phoneField.description }}
        </p>
        <p v-if="errors?.phone" class="text-destructive text-sm">
          {{ errors.phone }}
        </p>
      </div>

      <div v-if="companyField || jobTitleField" class="grid gap-4 sm:grid-cols-2">
        <FieldRenderer
          v-if="companyField"
          :field="companyField"
          :model-value="values[companyField.id]"
          :error="errors?.[companyField.id]"
          :disabled="disabled || isLocked(companyField.id)"
          @update:model-value="updateExtra(companyField.id, $event)"
        />
        <FieldRenderer
          v-if="jobTitleField"
          :field="jobTitleField"
          :model-value="values[jobTitleField.id]"
          :error="errors?.[jobTitleField.id]"
          :disabled="disabled || isLocked(jobTitleField.id)"
          @update:model-value="updateExtra(jobTitleField.id, $event)"
        />
      </div>

      <FieldRenderer
        v-if="websiteField"
        :field="websiteField"
        :model-value="values[websiteField.id]"
        :error="errors?.[websiteField.id]"
        :disabled="disabled || isLocked(websiteField.id)"
        @update:model-value="updateExtra(websiteField.id, $event)"
      />

      <FieldRenderer
        v-if="streetField"
        :field="streetField"
        :model-value="values[streetField.id]"
        :error="errors?.[streetField.id]"
        :disabled="disabled || isLocked(streetField.id)"
        @update:model-value="updateExtra(streetField.id, $event)"
      />

      <div v-if="postalCodeField || cityField" class="grid gap-4 sm:grid-cols-[1fr_2fr]">
        <FieldRenderer
          v-if="postalCodeField"
          :field="postalCodeField"
          :model-value="values[postalCodeField.id]"
          :error="errors?.[postalCodeField.id]"
          :disabled="disabled || isLocked(postalCodeField.id)"
          @update:model-value="updateExtra(postalCodeField.id, $event)"
        />
        <FieldRenderer
          v-if="cityField"
          :field="cityField"
          :model-value="values[cityField.id]"
          :error="errors?.[cityField.id]"
          :disabled="disabled || isLocked(cityField.id)"
          @update:model-value="updateExtra(cityField.id, $event)"
        />
      </div>

      <FieldRenderer
        v-if="countryField"
        :field="countryField"
        :model-value="values[countryField.id]"
        :error="errors?.[countryField.id]"
        :disabled="disabled || isLocked(countryField.id)"
        @update:model-value="updateExtra(countryField.id, $event)"
      />

      <FieldRenderer
        v-if="notesField"
        :field="notesField"
        :model-value="values[notesField.id]"
        :error="errors?.[notesField.id]"
        :disabled="disabled || isLocked(notesField.id)"
        @update:model-value="updateExtra(notesField.id, $event)"
      />
    </div>
  </div>
</template>
