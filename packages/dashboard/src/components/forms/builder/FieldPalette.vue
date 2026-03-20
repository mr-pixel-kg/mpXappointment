<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import {
  Type,
  Mail,
  Phone,
  Hash,
  AlignLeft,
  ChevronDown,
  ListChecks,
  Circle,
  CheckSquare,
  Star,
  Calendar,
  Clock,
  CalendarClock,
  Heading,
  Text,
  Minus,
} from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  FIELD_TYPE_CONFIG,
  getFieldTypesByCategory,
  type FormFieldType as FormFieldTypeType,
} from '@/types';

const emit = defineEmits<{
  add: [type: FormFieldTypeType];
}>();

const { t } = useI18n();

const iconMap: Record<string, typeof Type> = {
  Type,
  Mail,
  Phone,
  Hash,
  AlignLeft,
  ChevronDown,
  ListChecks,
  Circle,
  CheckSquare,
  Star,
  Calendar,
  Clock,
  CalendarClock,
  Heading,
  Text,
  Minus,
};

function getIcon(iconName: string) {
  return iconMap[iconName] || Type;
}

const categories = [
  { key: 'text', labelKey: 'forms.builder.categories.text' },
  { key: 'choice', labelKey: 'forms.builder.categories.choice' },
  { key: 'datetime', labelKey: 'forms.builder.categories.datetime' },
  { key: 'layout', labelKey: 'forms.builder.categories.layout' },
] as const;
</script>

<template>
  <div class="space-y-2">
    <div class="text-muted-foreground text-xs font-medium tracking-wide uppercase">
      {{ t('forms.builder.addField') }}
    </div>

    <div class="space-y-2">
      <Collapsible
        v-for="category in categories"
        :key="category.key"
        :default-open="category.key === 'text'"
      >
        <CollapsibleTrigger
          class="hover:bg-muted/50 flex w-full items-center justify-between rounded-md px-2 py-1.5 text-sm font-medium transition-colors"
        >
          {{ t(category.labelKey) }}
          <ChevronDown
            class="text-muted-foreground h-4 w-4 transition-transform [[data-state=open]_&]:rotate-180"
          />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div class="flex flex-wrap gap-1 px-2 py-2">
            <Button
              v-for="fieldType in getFieldTypesByCategory(category.key)"
              :key="fieldType"
              type="button"
              variant="outline"
              size="sm"
              class="h-8 gap-1.5 text-xs"
              @click="emit('add', fieldType)"
            >
              <component
                :is="getIcon(FIELD_TYPE_CONFIG[fieldType].icon)"
                class="h-3.5 w-3.5"
              />
              {{ t(FIELD_TYPE_CONFIG[fieldType].labelKey) }}
            </Button>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>
  </div>
</template>
