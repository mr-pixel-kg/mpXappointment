<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Loader2, AlertTriangle, Copy, Check } from 'lucide-vue-next';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { API_KEY_SCOPE_OPTIONS } from '@/constants/api-key-scopes';
import type { ApiKeyCreatedResponseDto, CreateApiKeyDto } from '@/types';

const { t } = useI18n();

const props = defineProps<{
  open: boolean;
  isLoading?: boolean;
  createdKey?: ApiKeyCreatedResponseDto | null;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  submit: [data: CreateApiKeyDto];
  copyKey: [value: string];
}>();

const name = ref('');
const selectedScopes = ref<Record<string, boolean>>({});
const expiry = ref<string>('90');
const copied = ref(false);

const scopes = computed(() =>
  API_KEY_SCOPE_OPTIONS.filter((option) => selectedScopes.value[option.permission]).map(
    (option) => option.permission,
  ),
);

const canSubmit = computed(() => name.value.trim().length > 0 && scopes.value.length > 0);

function reset(): void {
  name.value = '';
  selectedScopes.value = {};
  expiry.value = '90';
  copied.value = false;
}

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) {
      reset();
    }
  },
);

function onSubmit(): void {
  if (!canSubmit.value) return;

  emit('submit', {
    name: name.value.trim(),
    scopes: scopes.value,
    expiresInDays: expiry.value === 'never' ? undefined : Number(expiry.value),
  });
}

function close(): void {
  emit('update:open', false);
}

async function onCopy(): Promise<void> {
  if (!props.createdKey) return;
  emit('copyKey', props.createdKey.key);
  copied.value = true;
}
</script>

<template>
  <Dialog
    :open="open"
    @update:open="close"
  >
    <DialogContent class="sm:max-w-lg">
      <template v-if="props.createdKey">
        <DialogHeader>
          <DialogTitle>{{ t('organizations.settings.createApiKeyDialog.createdTitle') }}</DialogTitle>
          <DialogDescription>
            {{ t('organizations.settings.createApiKeyDialog.createdDescription') }}
          </DialogDescription>
        </DialogHeader>

        <div class="space-y-4 py-4">
          <Alert variant="destructive">
            <AlertTriangle class="h-4 w-4" />
            <AlertDescription>
              {{ t('organizations.settings.createApiKeyDialog.createdWarning') }}
            </AlertDescription>
          </Alert>

          <div class="flex items-center gap-2">
            <Input
              :model-value="props.createdKey.key"
              readonly
              class="font-mono text-xs"
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              @click="onCopy"
            >
              <Check
                v-if="copied"
                class="h-4 w-4"
              />
              <Copy
                v-else
                class="h-4 w-4"
              />
            </Button>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            @click="close"
          >
            {{ t('organizations.settings.createApiKeyDialog.done') }}
          </Button>
        </DialogFooter>
      </template>

      <template v-else>
        <DialogHeader>
          <DialogTitle>{{ t('organizations.settings.createApiKeyDialog.title') }}</DialogTitle>
          <DialogDescription>
            {{ t('organizations.settings.createApiKeyDialog.description') }}
          </DialogDescription>
        </DialogHeader>

        <form @submit.prevent="onSubmit">
          <FieldGroup class="gap-4 py-4">
            <Field>
              <FieldLabel>
                {{ t('organizations.settings.createApiKeyDialog.nameLabel') }}
              </FieldLabel>
              <Input
                v-model="name"
                :disabled="props.isLoading"
                :placeholder="t('organizations.settings.createApiKeyDialog.namePlaceholder')"
              />
            </Field>

            <Field>
              <FieldLabel>
                {{ t('organizations.settings.createApiKeyDialog.scopesLabel') }}
              </FieldLabel>
              <div class="space-y-2">
                <label
                  v-for="option in API_KEY_SCOPE_OPTIONS"
                  :key="option.permission"
                  class="flex items-center gap-2"
                >
                  <Checkbox
                    :model-value="selectedScopes[option.permission] ?? false"
                    :disabled="props.isLoading"
                    @update:model-value="
                      (value) => (selectedScopes[option.permission] = value === true)
                    "
                  />
                  <Label class="font-normal">{{ t(option.labelKey) }}</Label>
                </label>
              </div>
            </Field>

            <Field>
              <FieldLabel>
                {{ t('organizations.settings.createApiKeyDialog.expiryLabel') }}
              </FieldLabel>
              <Select
                :model-value="expiry"
                :disabled="props.isLoading"
                @update:model-value="(val) => (expiry = String(val))"
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">
                    {{ t('organizations.settings.createApiKeyDialog.expiry30') }}
                  </SelectItem>
                  <SelectItem value="60">
                    {{ t('organizations.settings.createApiKeyDialog.expiry60') }}
                  </SelectItem>
                  <SelectItem value="90">
                    {{ t('organizations.settings.createApiKeyDialog.expiry90') }}
                  </SelectItem>
                  <SelectItem value="never">
                    {{ t('organizations.settings.createApiKeyDialog.expiryNever') }}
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
              {{ t('organizations.settings.createApiKeyDialog.submit') }}
            </Button>
          </DialogFooter>
        </form>
      </template>
    </DialogContent>
  </Dialog>
</template>
