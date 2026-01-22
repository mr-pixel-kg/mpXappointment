<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Eye, EyeOff } from 'lucide-vue-next';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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

function togglePasswordVisibility() {
  showPassword.value = !showPassword.value;
}
</script>

<template>
  <div class="space-y-2">
    <Label :for="fieldKey" class="flex items-center gap-2">
      {{ fieldKey }}
      <span v-if="config.required" class="text-destructive">*</span>
      <Badge v-if="showInheritedBadge" variant="outline" class="text-xs">
        {{ t('plugins.config.inheritedFromOrg') }}
      </Badge>
    </Label>
    <div class="relative">
      <Input
        :id="fieldKey"
        v-model="value"
        :type="showPassword ? 'text' : 'password'"
        :placeholder="t('plugins.config.secretPlaceholder')"
        :disabled="disabled"
        :class="{ 'border-destructive': error, 'pr-10': true }"
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        class="absolute top-1/2 right-1 h-7 w-7 -translate-y-1/2"
        @click="togglePasswordVisibility"
      >
        <Eye v-if="!showPassword" class="h-4 w-4" />
        <EyeOff v-else class="h-4 w-4" />
        <span class="sr-only">
          {{ showPassword ? t('common.actions.hidePassword') : t('common.actions.showPassword') }}
        </span>
      </Button>
    </div>
    <p v-if="config.description" class="text-muted-foreground text-sm">
      {{ config.description }}
    </p>
    <p v-if="error" class="text-destructive text-sm">
      {{ error }}
    </p>
  </div>
</template>
