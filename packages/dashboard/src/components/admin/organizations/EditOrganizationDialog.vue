<script setup lang="ts">
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import type { OrganizationResponseDto, UpdateOrganizationDto } from '@/types';
import { organizationsApi } from '@/api/organizations.api';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const props = defineProps<{
  open: boolean;
  organization: OrganizationResponseDto | null;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  updated: [];
}>();

const { t } = useI18n();

const isUpdating = ref(false);
const formData = ref({
  name: '',
  slug: '',
});

watch(
  () => props.organization,
  (organization) => {
    if (organization) {
      formData.value = {
        name: organization.name,
        slug: organization.slug,
      };
    }
  },
  { immediate: true },
);

async function handleSubmit() {
  if (!props.organization) return;

  isUpdating.value = true;
  try {
    const updateDto: UpdateOrganizationDto = {};

    if (formData.value.name !== props.organization.name) {
      updateDto.name = formData.value.name;
    }
    if (formData.value.slug !== props.organization.slug) {
      updateDto.slug = formData.value.slug;
    }

    if (Object.keys(updateDto).length === 0) {
      emit('update:open', false);
      return;
    }

    await organizationsApi.update(props.organization.id, updateDto);
    toast.success(t('admin.organizations.edit.success'));
    emit('updated');
    emit('update:open', false);
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('admin.organizations.edit.error')));
  } finally {
    isUpdating.value = false;
  }
}

function handleCancel() {
  emit('update:open', false);
}
</script>

<template>
  <Dialog
    :open="props.open"
    @update:open="emit('update:open', $event)"
  >
    <DialogContent class="sm:max-w-[500px]">
      <DialogHeader>
        <DialogTitle>{{ t('admin.organizations.edit.title') }}</DialogTitle>
        <DialogDescription>
          {{ t('admin.organizations.edit.description') }}
        </DialogDescription>
      </DialogHeader>

      <form @submit.prevent="handleSubmit">
        <div class="grid gap-4 py-4">
          <div class="grid gap-2">
            <Label for="name">{{ t('admin.organizations.edit.name') }}</Label>
            <Input
              id="name"
              v-model="formData.name"
              :disabled="isUpdating"
              :placeholder="t('admin.organizations.edit.namePlaceholder')"
            />
          </div>

          <div class="grid gap-2">
            <Label for="slug">{{ t('admin.organizations.edit.slug') }}</Label>
            <Input
              id="slug"
              v-model="formData.slug"
              :disabled="isUpdating"
              :placeholder="t('admin.organizations.edit.slugPlaceholder')"
            />
            <p class="text-muted-foreground text-sm">
              {{ t('admin.organizations.edit.slugDescription') }}
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            :disabled="isUpdating"
            @click="handleCancel"
          >
            {{ t('common.actions.cancel') }}
          </Button>
          <Button
            type="submit"
            :disabled="isUpdating"
          >
            {{ isUpdating ? t('common.status.saving') : t('common.actions.saveChanges') }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
