<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Eye, EyeOff } from 'lucide-vue-next';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Field, FieldLabel, FieldDescription, FieldError } from '@/components/ui/field';
import type { ConfigField } from '@/types';

const { t } = useI18n();

const props = defineProps<{
  fieldKey: string;
  config: ConfigField;
  modelValue?: string | null;
  inheritedValue?: string | null;
  error?: string;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: string];
}>();

const showPassword = ref(false);

const value = computed({
  get: () => props.modelValue ?? '',
  set: (val) => emit('update:modelValue', val),
});

const showInheritedBadge = computed(
  () => props.inheritedValue !== undefined && props.inheritedValue !== null && !props.modelValue,
);
</script>

<template>
  <Field :data-invalid="!!error || undefined">
    <FieldLabel :for="fieldKey">
      {{ config.label || fieldKey }}
      <span
        v-if="config.required"
        class="text-destructive"
      >*</span>
      <Badge
        v-if="showInheritedBadge"
        variant="outline"
        class="text-xs font-normal"
      >
        {{ t('plugins.config.inheritedFromOrg') }}
      </Badge>
    </FieldLabel>
    <div class="relative">
      <Input
        :id="fieldKey"
        v-model="value"
        :type="showPassword ? 'text' : 'password'"
        :placeholder="config.placeholder ?? t('plugins.config.secretPlaceholder')"
        :disabled="disabled"
        :aria-invalid="!!error || undefined"
        class="pr-10"
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        class="text-muted-foreground hover:text-foreground absolute top-1/2 right-1 h-7 w-7 -translate-y-1/2"
        tabindex="-1"
        @click="showPassword = !showPassword"
      >
        <Eye
          v-if="!showPassword"
          class="h-4 w-4"
        />
        <EyeOff
          v-else
          class="h-4 w-4"
        />
      </Button>
    </div>
    <FieldDescription v-if="config.description">
      {{ config.description }}
    </FieldDescription>
    <FieldError
      v-if="error"
      :errors="[error]"
    />
  </Field>
</template>
