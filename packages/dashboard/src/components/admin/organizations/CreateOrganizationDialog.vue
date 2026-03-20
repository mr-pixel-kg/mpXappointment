<script setup lang="ts">
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { toast } from 'vue-sonner';
import type { CreateOrganizationDto } from '@/types';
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
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  created: [];
}>();

const { t } = useI18n();

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

const isCreating = ref(false);
const formData = ref({
  name: '',
  slug: '',
});
const autoSlug = ref(true);

watch(
  () => formData.value.name,
  (name) => {
    if (autoSlug.value) {
      formData.value.slug = generateSlug(name);
    }
  },
);

watch(
  () => props.open,
  (open) => {
    if (!open) {
      formData.value = { name: '', slug: '' };
      autoSlug.value = true;
    }
  },
);

function handleSlugInput() {
  autoSlug.value = false;
}

async function handleSubmit() {
  if (!formData.value.name.trim() || !formData.value.slug.trim()) {
    return;
  }

  isCreating.value = true;
  try {
    const payload: CreateOrganizationDto = {
      name: formData.value.name.trim(),
      slug: formData.value.slug.trim(),
    };
    await organizationsApi.create(payload);
    toast.success(t('admin.organizations.create.success'));
    emit('created');
    emit('update:open', false);
  } catch (error) {
    toast.error(getApiErrorMessage(error, t('admin.organizations.create.error')));
  } finally {
    isCreating.value = false;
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
        <DialogTitle>{{ t('admin.organizations.create.title') }}</DialogTitle>
        <DialogDescription>
          {{ t('admin.organizations.create.description') }}
        </DialogDescription>
      </DialogHeader>

      <form @submit.prevent="handleSubmit">
        <div class="grid gap-4 py-4">
          <div class="grid gap-2">
            <Label for="name">{{ t('admin.organizations.create.name') }}</Label>
            <Input
              id="name"
              v-model="formData.name"
              :disabled="isCreating"
              :placeholder="t('admin.organizations.create.namePlaceholder')"
            />
          </div>

          <div class="grid gap-2">
            <Label for="slug">{{ t('admin.organizations.create.slug') }}</Label>
            <Input
              id="slug"
              v-model="formData.slug"
              :disabled="isCreating"
              :placeholder="t('admin.organizations.create.slugPlaceholder')"
              @input="handleSlugInput"
            />
            <p class="text-muted-foreground text-sm">
              {{ t('admin.organizations.create.slugDescription') }}
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            :disabled="isCreating"
            @click="handleCancel"
          >
            {{ t('common.actions.cancel') }}
          </Button>
          <Button
            type="submit"
            :disabled="isCreating || !formData.name.trim() || !formData.slug.trim()"
          >
            {{ isCreating ? t('common.status.creating') : t('admin.organizations.create.submit') }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
