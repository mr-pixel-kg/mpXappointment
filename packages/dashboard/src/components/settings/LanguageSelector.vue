<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Loader2 } from 'lucide-vue-next';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { SUPPORTED_LOCALES, type SupportedLocale } from '@/i18n';

const props = defineProps<{
  currentLanguage: string;
  isLoading?: boolean;
}>();

const emit = defineEmits<{
  change: [language: SupportedLocale];
}>();

const { t } = useI18n();

const languageOptions = computed(() =>
  Object.entries(SUPPORTED_LOCALES).map(([code, info]) => ({
    value: code as SupportedLocale,
    label: t(`settings.language.options.${code}`),
    nativeName: info.nativeName,
  })),
);

type AcceptableValue = string | number | bigint | Record<string, unknown> | null;

function handleLanguageChange(value: AcceptableValue) {
  if (typeof value === 'string' && value !== props.currentLanguage) {
    emit('change', value as SupportedLocale);
  }
}
</script>

<template>
  <Field>
    <FieldLabel for="language">
      {{ t('settings.language.label') }}
    </FieldLabel>
    <Select
      :model-value="props.currentLanguage"
      :disabled="props.isLoading"
      @update:model-value="handleLanguageChange"
    >
      <SelectTrigger
        id="language"
        class="w-full sm:w-[200px]"
      >
        <Loader2
          v-if="props.isLoading"
          class="mr-2 h-4 w-4 animate-spin"
        />
        <SelectValue :placeholder="t('settings.language.label')" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem
          v-for="option in languageOptions"
          :key="option.value"
          :value="option.value"
        >
          {{ option.label }} ({{ option.nativeName }})
        </SelectItem>
      </SelectContent>
    </Select>
    <FieldDescription>{{ t('settings.language.description') }}</FieldDescription>
  </Field>
</template>
