<script setup lang="ts">
import { computed, watch } from 'vue';
import { toTypedSchema } from '@vee-validate/zod';
import { useForm, Field as VeeField } from 'vee-validate';
import { useI18n } from 'vue-i18n';
import { z } from 'zod';
import { Loader2 } from 'lucide-vue-next';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { CreateInvitationDto, OrganizationRole } from '@/types';

const { t } = useI18n();

const props = defineProps<{
  open: boolean;
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  submit: [data: CreateInvitationDto];
}>();

const schema = computed(() =>
  z.object({
    email: z.string().email(t('organizations.settings.inviteDialog.invalidEmail')),
    role: z.enum(['admin', 'member'] as const),
  }),
);

const validationSchema = computed(() => toTypedSchema(schema.value));

const { handleSubmit, resetForm, meta, values, setFieldValue } = useForm({
  validationSchema,
  initialValues: {
    email: '',
    role: 'member' as Exclude<OrganizationRole, 'owner'>,
  },
});

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) {
      resetForm();
    }
  },
);

const onSubmit = handleSubmit((formValues) => {
  emit('submit', {
    email: formValues.email,
    role: formValues.role,
  });
});

function close() {
  emit('update:open', false);
}

const canSubmit = computed(() => meta.value.valid && meta.value.dirty);
</script>

<template>
  <Dialog :open="open" @update:open="close">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{{ t('organizations.settings.inviteDialog.title') }}</DialogTitle>
        <DialogDescription>
          {{ t('organizations.settings.inviteDialog.description') }}
        </DialogDescription>
      </DialogHeader>

      <form @submit="onSubmit">
        <FieldGroup class="gap-4 py-4">
          <VeeField v-slot="{ value, handleChange, handleBlur, errors }" name="email">
            <Field :data-invalid="!!errors.length">
              <FieldLabel for="invite-email">{{
                t('organizations.settings.inviteDialog.emailLabel')
              }}</FieldLabel>
              <Input
                id="invite-email"
                type="email"
                :model-value="value ?? ''"
                :placeholder="t('organizations.settings.inviteDialog.emailPlaceholder')"
                :disabled="props.isLoading"
                :aria-invalid="!!errors.length"
                @update:model-value="handleChange"
                @blur="handleBlur"
              />
              <FieldError v-if="errors.length" :errors="errors" />
            </Field>
          </VeeField>

          <VeeField v-slot="{ errors }" name="role">
            <Field :data-invalid="!!errors.length">
              <FieldLabel for="invite-role">{{
                t('organizations.settings.inviteDialog.roleLabel')
              }}</FieldLabel>
              <Select
                :model-value="values.role"
                :disabled="props.isLoading"
                @update:model-value="
                  (val) => setFieldValue('role', val as Exclude<OrganizationRole, 'owner'>)
                "
              >
                <SelectTrigger id="invite-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="member">
                    {{ t('organizations.settings.roles.member') }}
                  </SelectItem>
                  <SelectItem value="admin">
                    {{ t('organizations.settings.roles.admin') }}
                  </SelectItem>
                </SelectContent>
              </Select>
              <FieldError v-if="errors.length" :errors="errors" />
            </Field>
          </VeeField>
        </FieldGroup>

        <DialogFooter>
          <Button type="button" variant="outline" :disabled="props.isLoading" @click="close">
            {{ t('common.cancel') }}
          </Button>
          <Button type="submit" :disabled="!canSubmit || props.isLoading">
            <Loader2 v-if="props.isLoading" class="animate-spin" />
            {{
              props.isLoading
                ? t('organizations.settings.inviteDialog.sending')
                : t('organizations.settings.inviteDialog.send')
            }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
