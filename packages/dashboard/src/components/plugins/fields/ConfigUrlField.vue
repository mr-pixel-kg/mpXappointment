<script setup lang="ts">
import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Field, FieldLabel, FieldDescription, FieldError } from '@/components/ui/field';
import { Link, ExternalLink, Check, X } from 'lucide-vue-next';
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

const value = computed({
  get: () => props.modelValue ?? '',
  set: (val) => emit('update:modelValue', val),
});

const showInheritedBadge = computed(
  () => props.inheritedValue !== undefined && props.inheritedValue !== null && !props.modelValue,
);

const touched = ref(false);

const isValidUrl = computed(() => {
  if (!value.value) return null;
  try {
    const url = new URL(value.value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
});

function handleBlur() {
  if (value.value) touched.value = true;
}

function openUrl() {
  if (isValidUrl.value && value.value) {
    window.open(value.value, '_blank', 'noopener,noreferrer');
  }
}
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
    <div class="flex items-center gap-2">
      <div class="relative flex-1">
        <Link class="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
        <Input
          :id="fieldKey"
          v-model="value"
          type="url"
          class="pr-8 pl-9 font-mono text-sm"
          :placeholder="
            showInheritedBadge ? String(inheritedValue) : (config.placeholder ?? 'https://')
          "
          :disabled="disabled"
          :aria-invalid="!!error || (touched && isValidUrl === false) || undefined"
          @blur="handleBlur"
        />
        <div
          v-if="touched && value && isValidUrl !== null"
          class="absolute top-1/2 right-3 -translate-y-1/2"
        >
          <Check
            v-if="isValidUrl"
            class="h-4 w-4 text-green-500"
          />
          <X
            v-else
            class="text-destructive h-4 w-4"
          />
        </div>
      </div>
      <Button
        v-if="isValidUrl"
        type="button"
        variant="outline"
        size="icon"
        :title="t('plugins.config.fields.url.openInNewTab')"
        @click="openUrl"
      >
        <ExternalLink class="h-4 w-4" />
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
