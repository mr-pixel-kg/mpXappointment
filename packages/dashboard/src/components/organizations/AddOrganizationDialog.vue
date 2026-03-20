<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { toTypedSchema } from '@vee-validate/zod';
import { Form as VeeForm, Field as VeeField } from 'vee-validate';
import { useI18n } from 'vue-i18n';
import { z } from 'zod';
import { Loader2, Building2, UserPlus } from 'lucide-vue-next';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useOrganizations } from '@/composables/useOrganizations';
import type { OrganizationResponseDto, MemberResponseDto } from '@/types';

const { t } = useI18n();

const props = withDefaults(
  defineProps<{
    open: boolean;
    defaultTab?: 'create' | 'join';
  }>(),
  {
    defaultTab: 'create',
  },
);

const emit = defineEmits<{
  'update:open': [value: boolean];
  created: [organization: OrganizationResponseDto];
  joined: [membership: MemberResponseDto];
}>();

const { createLoading, joinLoading, handleCreateOrganization, handleJoinOrganization } =
  useOrganizations();

const isLoading = computed(() => createLoading.value || joinLoading.value);
const activeTab = ref<'create' | 'join'>('create');
const slugTouched = ref(false);
const formKey = ref(0);

const createSchema = computed(() =>
  z.object({
    name: z
      .string()
      .min(2, t('organizations.validation.nameMinLength'))
      .max(100, t('organizations.validation.nameMaxLength')),
    slug: z
      .string()
      .min(2, t('organizations.validation.slugMinLength'))
      .max(100, t('organizations.validation.slugMaxLength'))
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, t('organizations.validation.slugFormat')),
  }),
);

const joinSchema = computed(() =>
  z.object({
    code: z
      .string()
      .min(7, t('organizations.validation.inviteCodeMinLength'))
      .max(9, t('organizations.validation.inviteCodeMaxLength'))
      .regex(/^[A-Z0-9]{4}-?[A-Z0-9]{4}$/, t('organizations.validation.inviteCodeFormat')),
  }),
);

const createValidationSchema = computed(() => toTypedSchema(createSchema.value));
const joinValidationSchema = computed(() => toTypedSchema(joinSchema.value));

const createInitialValues = { name: '', slug: '' };
const joinInitialValues = { code: '' };

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function handleSlugInput(value: string | number, handleChange: (val: string) => void) {
  slugTouched.value = true;
  handleChange(
    String(value)
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, ''),
  );
}

function handleNameChange(
  value: string | number,
  handleChange: (val: string) => void,
  setFieldValue: (field: string, value: string) => void,
) {
  const strValue = String(value);
  handleChange(strValue);
  if (!slugTouched.value) {
    setFieldValue('slug', strValue ? generateSlug(strValue) : '');
  }
}

function handleInviteCodeInput(value: string | number, handleChange: (val: string) => void) {
  let code = String(value)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  if (code.length > 4) {
    code = `${code.slice(0, 4)}-${code.slice(4, 8)}`;
  }
  handleChange(code);
}

async function onCreateSubmit(values: { name?: string; slug?: string }) {
  const result = await handleCreateOrganization({ name: values.name!, slug: values.slug! });
  if (result) {
    emit('update:open', false);
    emit('created', result);
  }
}

async function onJoinSubmit(values: { code?: string }) {
  const result = await handleJoinOrganization({ code: values.code! });
  if (result) {
    emit('update:open', false);
    emit('joined', result);
  }
}

function close() {
  emit('update:open', false);
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      activeTab.value = props.defaultTab;
    } else {
      slugTouched.value = false;
      formKey.value++;
    }
  },
);
</script>

<template>
  <Dialog
    :open="open"
    @update:open="close"
  >
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{{ t('organizations.dialog.title') }}</DialogTitle>
        <DialogDescription>{{ t('organizations.dialog.description') }}</DialogDescription>
      </DialogHeader>

      <Tabs
        v-model="activeTab"
        class="w-full"
      >
        <TabsList class="grid w-full grid-cols-2">
          <TabsTrigger
            value="create"
            class="gap-2"
          >
            <Building2 class="h-4 w-4" />
            {{ t('organizations.tabs.create') }}
          </TabsTrigger>
          <TabsTrigger
            value="join"
            class="gap-2"
          >
            <UserPlus class="h-4 w-4" />
            {{ t('organizations.tabs.join') }}
          </TabsTrigger>
        </TabsList>

        <TabsContent
          value="create"
          class="mt-4"
        >
          <VeeForm
            :key="`create-${formKey}`"
            v-slot="{ meta, setFieldValue }"
            :validation-schema="createValidationSchema"
            :initial-values="createInitialValues"
            @submit="onCreateSubmit"
          >
            <FieldGroup class="gap-4 py-4">
              <VeeField
                v-slot="{ value, handleChange, handleBlur, errors }"
                name="name"
              >
                <Field :data-invalid="!!errors.length">
                  <FieldLabel for="org-name">
                    {{ t('organizations.create.nameLabel') }}
                  </FieldLabel>
                  <Input
                    id="org-name"
                    type="text"
                    :model-value="value ?? ''"
                    :placeholder="t('organizations.create.namePlaceholder')"
                    :disabled="isLoading"
                    :aria-invalid="!!errors.length"
                    @update:model-value="
                      (val) => handleNameChange(val, handleChange, setFieldValue)
                    "
                    @blur="handleBlur"
                  />
                  <FieldDescription>
                    {{ t('organizations.create.nameDescription') }}
                  </FieldDescription>
                  <FieldError
                    v-if="errors.length"
                    :errors="errors"
                  />
                </Field>
              </VeeField>

              <VeeField
                v-slot="{ value, handleChange, handleBlur, errors }"
                name="slug"
              >
                <Field :data-invalid="!!errors.length">
                  <FieldLabel for="org-slug">
                    {{ t('organizations.create.slugLabel') }}
                  </FieldLabel>
                  <Input
                    id="org-slug"
                    type="text"
                    :model-value="value ?? ''"
                    :placeholder="t('organizations.create.slugPlaceholder')"
                    :disabled="isLoading"
                    :aria-invalid="!!errors.length"
                    @update:model-value="(val) => handleSlugInput(val, handleChange)"
                    @blur="handleBlur"
                  />
                  <FieldDescription>
                    {{ t('organizations.create.slugDescription') }}
                  </FieldDescription>
                  <FieldError
                    v-if="errors.length"
                    :errors="errors"
                  />
                </Field>
              </VeeField>
            </FieldGroup>

            <div class="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                :disabled="isLoading"
                @click="close"
              >
                {{ t('common.actions.cancel') }}
              </Button>
              <Button
                type="submit"
                :disabled="!meta.dirty || isLoading"
              >
                <Loader2
                  v-if="isLoading"
                  class="mr-2 h-4 w-4 animate-spin"
                />
                {{ isLoading ? t('common.status.creating') : t('organizations.create.submit') }}
              </Button>
            </div>
          </VeeForm>
        </TabsContent>

        <TabsContent
          value="join"
          class="mt-4"
        >
          <VeeForm
            :key="`join-${formKey}`"
            v-slot="{ meta }"
            :validation-schema="joinValidationSchema"
            :initial-values="joinInitialValues"
            @submit="onJoinSubmit"
          >
            <FieldGroup class="gap-4 py-4">
              <VeeField
                v-slot="{ value, handleChange, handleBlur, errors }"
                name="code"
              >
                <Field :data-invalid="!!errors.length">
                  <FieldLabel for="invite-code">
                    {{ t('organizations.join.inviteCodeLabel') }}
                  </FieldLabel>
                  <Input
                    id="invite-code"
                    type="text"
                    :model-value="value ?? ''"
                    :placeholder="t('organizations.join.inviteCodePlaceholder')"
                    :disabled="isLoading"
                    :aria-invalid="!!errors.length"
                    class="text-center font-mono text-lg tracking-wider uppercase"
                    maxlength="9"
                    @update:model-value="(val) => handleInviteCodeInput(val, handleChange)"
                    @blur="handleBlur"
                  />
                  <FieldDescription>
                    {{ t('organizations.join.inviteCodeDescription') }}
                  </FieldDescription>
                  <FieldError
                    v-if="errors.length"
                    :errors="errors"
                  />
                </Field>
              </VeeField>
            </FieldGroup>

            <div class="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                :disabled="isLoading"
                @click="close"
              >
                {{ t('common.actions.cancel') }}
              </Button>
              <Button
                type="submit"
                :disabled="!meta.dirty || isLoading"
              >
                <Loader2
                  v-if="isLoading"
                  class="mr-2 h-4 w-4 animate-spin"
                />
                {{ isLoading ? t('common.status.joining') : t('organizations.join.submit') }}
              </Button>
            </div>
          </VeeForm>
        </TabsContent>
      </Tabs>
    </DialogContent>
  </Dialog>
</template>
