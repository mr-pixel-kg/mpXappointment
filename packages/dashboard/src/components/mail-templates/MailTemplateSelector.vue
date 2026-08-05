<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Unlink } from 'lucide-vue-next';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import {
  MAIL_TEMPLATE_LABELS,
  MAIL_TEMPLATE_LANGUAGES,
  MailTemplateType,
} from '@/types/mail-template.types';
import type { MailTemplateLanguage } from '@/types/mail-template.types';

const props = defineProps<{
  disabled?: boolean;
  unlinkedLanguages?: MailTemplateLanguage[];
}>();

function isUnlinked(lang: MailTemplateLanguage): boolean {
  return props.unlinkedLanguages?.includes(lang) ?? false;
}

const templateType = defineModel<MailTemplateType>('templateType', { required: true });
const language = defineModel<MailTemplateLanguage>('language', { required: true });

const { t } = useI18n();

const templateTypes = Object.values(MailTemplateType);
</script>

<template>
  <div class="flex items-center gap-4">
    <Select
      v-model="templateType"
      :disabled="disabled"
    >
      <SelectTrigger
        class="w-[280px]"
        :aria-label="t('mailTemplates.selectTemplate')"
      >
        <SelectValue :placeholder="t('mailTemplates.selectTemplate')" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem
          v-for="type in templateTypes"
          :key="type"
          :value="type"
        >
          {{ t(MAIL_TEMPLATE_LABELS[type]) }}
        </SelectItem>
      </SelectContent>
    </Select>

    <div
      class="flex gap-1"
      role="group"
      :aria-label="t('mailTemplates.selectLanguage')"
    >
      <Button
        v-for="lang in MAIL_TEMPLATE_LANGUAGES"
        :key="lang"
        :variant="language === lang ? 'default' : 'outline'"
        :aria-pressed="language === lang"
        :aria-label="
          isUnlinked(lang)
            ? t('mailTemplates.languageOwnTemplate', { language: lang.toUpperCase() })
            : t('mailTemplates.languageShared', { language: lang.toUpperCase() })
        "
        :disabled="disabled"
        size="sm"
        @click="language = lang"
      >
        {{ lang.toUpperCase() }}
        <Unlink
          v-if="isUnlinked(lang)"
          class="ml-1.5 h-3 w-3"
          aria-hidden="true"
        />
      </Button>
    </div>
  </div>
</template>
