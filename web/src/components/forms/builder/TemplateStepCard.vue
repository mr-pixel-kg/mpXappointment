<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import {
  Lock,
  CalendarCheck,
  UserCircle,
  ClipboardCheck,
  FileText,
  Calendar,
  Clock,
  Timer,
  User,
  Mail,
  Phone,
} from 'lucide-vue-next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { TemplateStepType, TEMPLATE_STEP_CONFIG } from '@/types';

const props = defineProps<{
  templateType: TemplateStepType;
}>();

const { t } = useI18n();

const config = TEMPLATE_STEP_CONFIG[props.templateType];

function getTemplateIcon(type: TemplateStepType) {
  switch (type) {
    case TemplateStepType.DATE_TIME_SELECT:
      return CalendarCheck;
    case TemplateStepType.CONTACT_INFO:
      return UserCircle;
    case TemplateStepType.SUMMARY:
      return ClipboardCheck;
    default:
      return FileText;
  }
}

function getFieldIcon(fieldName: string) {
  const icons: Record<string, typeof Calendar> = {
    date: Calendar,
    time: Clock,
    duration: Timer,
    firstName: User,
    lastName: User,
    email: Mail,
    phone: Phone,
  };
  return icons[fieldName] || FileText;
}
</script>

<template>
  <Card class="border-primary/20 bg-primary/5">
    <CardHeader>
      <div class="flex items-start justify-between">
        <div class="flex items-center gap-3">
          <div
            class="bg-primary/10 text-primary flex h-12 w-12 items-center justify-center rounded-lg"
          >
            <component :is="getTemplateIcon(templateType)" class="h-6 w-6" />
          </div>
          <div>
            <CardTitle class="flex items-center gap-2">
              {{ t(config.labelKey) }}
              <Badge variant="secondary" class="text-xs">
                <Lock class="mr-1 h-3 w-3" />
                {{ t('forms.builder.templateBadge') }}
              </Badge>
            </CardTitle>
            <CardDescription class="mt-1">
              {{ t(config.descriptionKey) }}
            </CardDescription>
          </div>
        </div>
      </div>
    </CardHeader>
    <CardContent class="space-y-4">
      <Alert>
        <Lock class="h-4 w-4" />
        <AlertDescription>
          {{ t('forms.builder.templateLockedInfo') }}
        </AlertDescription>
      </Alert>

      <div v-if="config.collectedFields.length > 0" class="space-y-2">
        <div class="text-muted-foreground text-xs font-medium tracking-wide uppercase">
          {{ t('forms.builder.collectedFields') }}
        </div>
        <div class="grid gap-2 sm:grid-cols-2">
          <div
            v-for="field in config.collectedFields"
            :key="field"
            class="bg-background flex items-center gap-2 rounded-md border p-3"
          >
            <component :is="getFieldIcon(field)" class="text-muted-foreground h-4 w-4" />
            <span class="text-sm capitalize">{{ field }}</span>
          </div>
        </div>
      </div>

      <div
        v-if="templateType === TemplateStepType.DATE_TIME_SELECT"
        class="text-muted-foreground text-sm"
      >
        <p>{{ t('forms.builder.templates.dateTimeSelect.integrationNote') }}</p>
      </div>

      <div v-if="templateType === TemplateStepType.SUMMARY" class="text-muted-foreground text-sm">
        <p>{{ t('forms.builder.templates.summary.displayNote') }}</p>
      </div>
    </CardContent>
  </Card>
</template>
