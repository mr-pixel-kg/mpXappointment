<script setup lang="ts">
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import type { CreateQuotaDto } from '@/types';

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
import { Switch } from '@/components/ui/switch';

const props = defineProps<{
  open: boolean;
  mode: 'create' | 'edit';
  initialData?: CreateQuotaDto;
  isUpdating: boolean;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  submit: [data: CreateQuotaDto];
  cancel: [];
}>();

const { t } = useI18n();

const formData = ref<CreateQuotaDto>({
  maxUsers: 10,
  maxCalendars: 5,
  maxForms: 5,
  isActive: true,
  apiKeysEnabled: false,
});

watch(
  () => props.open,
  (open) => {
    if (open && props.initialData) {
      formData.value = { ...props.initialData };
    } else if (open && !props.initialData) {
      formData.value = {
        maxUsers: 10,
        maxCalendars: 5,
        maxForms: 5,
        isActive: true,
        apiKeysEnabled: false,
      };
    }
  },
  { immediate: true },
);

function handleSubmit() {
  emit('submit', formData.value);
}
</script>

<template>
  <Dialog
    :open="props.open"
    @update:open="emit('update:open', $event)"
  >
    <DialogContent>
      <DialogHeader>
        <DialogTitle>
          {{
            mode === 'create'
              ? t('admin.organizations.quotaForm.createTitle')
              : t('admin.organizations.quotaForm.editTitle')
          }}
        </DialogTitle>
        <DialogDescription>
          {{
            mode === 'create'
              ? t('admin.organizations.quotaForm.createDescription')
              : t('admin.organizations.quotaForm.editDescription')
          }}
        </DialogDescription>
      </DialogHeader>
      <div class="grid gap-4 py-4">
        <div class="grid gap-2">
          <Label for="maxUsers">{{ t('admin.organizations.quota.maxUsers') }}</Label>
          <Input
            id="maxUsers"
            v-model.number="formData.maxUsers"
            type="number"
            min="1"
          />
        </div>
        <div class="grid gap-2">
          <Label for="maxCalendars">{{ t('admin.organizations.quota.maxCalendars') }}</Label>
          <Input
            id="maxCalendars"
            v-model.number="formData.maxCalendars"
            type="number"
            min="1"
          />
        </div>
        <div class="grid gap-2">
          <Label for="maxForms">{{ t('admin.organizations.quota.maxForms') }}</Label>
          <Input
            id="maxForms"
            v-model.number="formData.maxForms"
            type="number"
            min="1"
          />
        </div>
        <div class="flex items-center gap-2">
          <Switch
            id="isActive"
            v-model:model-value="formData.isActive"
          />
          <Label for="isActive">{{ t('admin.common.active') }}</Label>
        </div>
        <div class="flex items-center gap-2">
          <Switch
            id="apiKeysEnabled"
            v-model:model-value="formData.apiKeysEnabled"
          />
          <Label for="apiKeysEnabled">{{ t('admin.organizations.quota.apiKeysEnabled') }}</Label>
        </div>
      </div>
      <DialogFooter>
        <Button
          variant="outline"
          @click="emit('cancel')"
        >
          {{ t('common.actions.cancel') }}
        </Button>
        <Button
          :disabled="isUpdating"
          @click="handleSubmit"
        >
          {{ mode === 'create' ? t('common.actions.create') : t('common.actions.save') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
