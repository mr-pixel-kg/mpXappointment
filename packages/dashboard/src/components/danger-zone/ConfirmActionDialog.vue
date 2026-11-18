<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Loader2 } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const props = defineProps<{
  title: string;
  description?: string;
  actionLabel: string;
  loadingLabel?: string;
  confirmText?: string;
  confirmDisabled?: boolean;
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  confirm: [];
}>();

const open = defineModel<boolean>('open', { required: true });

const { t } = useI18n();
const typed = ref('');
const inputId = useId();

const canConfirm = computed(
  () => !props.confirmDisabled && (!props.confirmText || typed.value === props.confirmText),
);

watch(open, (isOpen) => {
  if (!isOpen) typed.value = '';
});

function handleSubmit(e: Event) {
  e.preventDefault();
  if (!canConfirm.value || props.isLoading) return;
  emit('confirm');
}
</script>

<template>
  <AlertDialog v-model:open="open">
    <AlertDialogContent>
      <form
        class="space-y-4"
        @submit="handleSubmit"
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{{ title }}</AlertDialogTitle>
          <AlertDialogDescription v-if="description">
            {{ description }}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div
          v-if="confirmText"
          class="space-y-2"
        >
          <Label :for="inputId">
            {{ t('common.confirmByTyping', { text: confirmText }) }}
          </Label>
          <Input
            :id="inputId"
            v-model="typed"
            type="text"
            autocomplete="off"
            :disabled="isLoading"
          />
        </div>

        <slot />

        <AlertDialogFooter>
          <AlertDialogCancel :disabled="isLoading">
            {{ t('common.actions.cancel') }}
          </AlertDialogCancel>
          <Button
            type="submit"
            variant="destructive"
            :disabled="!canConfirm || isLoading"
          >
            <Loader2
              v-if="isLoading"
              class="h-4 w-4 animate-spin"
            />
            {{ isLoading && loadingLabel ? loadingLabel : actionLabel }}
          </Button>
        </AlertDialogFooter>
      </form>
    </AlertDialogContent>
  </AlertDialog>
</template>
