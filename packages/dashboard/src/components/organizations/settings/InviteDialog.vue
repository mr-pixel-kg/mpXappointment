<script setup lang="ts">
import { computed, watch, ref, toRef } from 'vue';
import { useI18n } from 'vue-i18n';
import { Loader2, AlertTriangle } from 'lucide-vue-next';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import {
  TagsInput,
  TagsInputInput,
  TagsInputItem,
  TagsInputItemDelete,
  TagsInputItemText,
} from '@/components/ui/tags-input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useBulkEmailValidation } from '@/composables/useBulkEmailValidation';
import type { OrganizationRole } from '@/types';

const { t } = useI18n();

const props = defineProps<{
  open: boolean;
  isLoading?: boolean;
  existingEmails?: string[];
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  submit: [data: { emails: string[]; role: Exclude<OrganizationRole, 'owner'> }];
}>();

const existingEmailsRef = toRef(() => props.existingEmails ?? []);
const { emails, invalidEmails, duplicateEmails, uniqueValidEmails, isValidEmail, clearEmails } =
  useBulkEmailValidation(existingEmailsRef);

const role = ref<Exclude<OrganizationRole, 'owner'>>('member');

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) {
      clearEmails();
      role.value = 'member';
    }
  },
);

watch(
  emails,
  (newEmails) => {
    const normalized = newEmails.map((e) => e.trim().toLowerCase());
    if (JSON.stringify(normalized) !== JSON.stringify(newEmails)) {
      emails.value = normalized;
    }
  },
  { deep: true },
);

function getEmailClass(email: string): string {
  if (!isValidEmail(email)) {
    return 'bg-destructive/10 border-destructive text-destructive';
  }
  if (duplicateEmails.value.includes(email)) {
    return 'bg-yellow-100 border-yellow-500 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400';
  }
  return '';
}

function onSubmit(): void {
  if (uniqueValidEmails.value.length === 0) return;

  emit('submit', {
    emails: uniqueValidEmails.value,
    role: role.value,
  });
}

function close(): void {
  emit('update:open', false);
}

const canSubmit = computed(() => uniqueValidEmails.value.length > 0);
const submitCount = computed(() => uniqueValidEmails.value.length);
</script>

<template>
  <Dialog
    :open="open"
    @update:open="close"
  >
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{{ t('organizations.settings.inviteDialog.title') }}</DialogTitle>
        <DialogDescription>
          {{ t('organizations.settings.inviteDialog.description') }}
        </DialogDescription>
      </DialogHeader>

      <form @submit.prevent="onSubmit">
        <FieldGroup class="gap-4 py-4">
          <Field>
            <FieldLabel>
              {{ t('organizations.settings.inviteDialog.emailsLabel') }}
            </FieldLabel>
            <TagsInput
              v-model="emails"
              :disabled="props.isLoading"
              :delimiter="/[,;\s]+/"
              add-on-paste
              class="min-h-[80px] items-start"
            >
              <TagsInputItem
                v-for="email in emails"
                :key="email"
                :value="email"
                :class="getEmailClass(email)"
              >
                <TagsInputItemText />
                <TagsInputItemDelete />
              </TagsInputItem>
              <TagsInputInput
                :placeholder="t('organizations.settings.inviteDialog.emailsPlaceholder')"
                class="min-w-[200px]"
              />
            </TagsInput>
            <p class="text-muted-foreground mt-1 text-xs">
              {{ t('organizations.settings.inviteDialog.emailsHint') }}
            </p>
          </Field>

          <Alert
            v-if="invalidEmails.length > 0"
            variant="destructive"
          >
            <AlertTriangle class="h-4 w-4" />
            <AlertDescription>
              {{
                t('organizations.settings.inviteDialog.invalidEmailsWarning', {
                  count: invalidEmails.length,
                  emails:
                    invalidEmails.slice(0, 3).join(', ') + (invalidEmails.length > 3 ? '...' : ''),
                })
              }}
            </AlertDescription>
          </Alert>

          <Alert
            v-if="duplicateEmails.length > 0"
            class="border-yellow-200 bg-yellow-50 text-yellow-800 dark:border-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300"
          >
            <AlertTriangle class="h-4 w-4" />
            <AlertDescription>
              {{
                t('organizations.settings.inviteDialog.duplicateEmailsWarning', {
                  count: duplicateEmails.length,
                  emails:
                    duplicateEmails.slice(0, 3).join(', ') +
                    (duplicateEmails.length > 3 ? '...' : ''),
                })
              }}
            </AlertDescription>
          </Alert>

          <Field>
            <FieldLabel>
              {{ t('organizations.settings.inviteDialog.roleLabel') }}
            </FieldLabel>
            <Select
              :model-value="role"
              :disabled="props.isLoading"
              @update:model-value="(val) => (role = val as Exclude<OrganizationRole, 'owner'>)"
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="member">
                  {{ t('roles.organization.member') }}
                </SelectItem>
                <SelectItem value="admin">
                  {{ t('roles.organization.admin') }}
                </SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </FieldGroup>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            :disabled="props.isLoading"
            @click="close"
          >
            {{ t('common.actions.cancel') }}
          </Button>
          <Button
            type="submit"
            :disabled="!canSubmit || props.isLoading"
          >
            <Loader2
              v-if="props.isLoading"
              class="animate-spin"
            />
            {{
              props.isLoading
                ? t('common.status.sending')
                : submitCount > 0
                  ? t('organizations.settings.inviteDialog.sendBulk', { count: submitCount })
                  : t('organizations.settings.inviteDialog.noValidEmails')
            }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
