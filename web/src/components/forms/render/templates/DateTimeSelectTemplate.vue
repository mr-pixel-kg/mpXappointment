<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Calendar, Clock, Timer } from 'lucide-vue-next';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { FormStep } from '@/types';

const props = defineProps<{
  step: FormStep;
  modelValue: {
    date: string;
    time: string;
    duration: number;
  };
  errors?: Record<string, string>;
  disabled?: boolean;
  previewMode?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: { date: string; time: string; duration: number }];
}>();

const { t } = useI18n();

const dateValue = computed({
  get: () => props.modelValue?.date ?? '',
  set: (val) => emit('update:modelValue', { ...props.modelValue, date: val }),
});

const timeValue = computed({
  get: () => props.modelValue?.time ?? '',
  set: (val) => emit('update:modelValue', { ...props.modelValue, time: val }),
});

const durationValue = computed({
  get: () => String(props.modelValue?.duration ?? 30),
  set: (val) => emit('update:modelValue', { ...props.modelValue, duration: Number(val) }),
});

const durationOptions = [
  { value: '15', label: '15 min' },
  { value: '30', label: '30 min' },
  { value: '45', label: '45 min' },
  { value: '60', label: '1 hour' },
  { value: '90', label: '1.5 hours' },
  { value: '120', label: '2 hours' },
];
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle class="flex items-center gap-2">
        <Calendar class="h-5 w-5" />
        {{ step.title || t('forms.render.templates.dateTimeSelect.title') }}
      </CardTitle>
      <CardDescription v-if="step.description">
        {{ step.description }}
      </CardDescription>
    </CardHeader>
    <CardContent class="space-y-4">
      <div class="space-y-2">
        <Label for="date" class="flex items-center gap-2">
          <Calendar class="text-muted-foreground h-4 w-4" />
          {{ t('forms.render.templates.dateTimeSelect.dateLabel') }}
          <span class="text-destructive">*</span>
        </Label>
        <Input
          id="date"
          v-model="dateValue"
          type="date"
          :disabled="disabled"
          :class="{ 'border-destructive': errors?.date }"
        />
        <p v-if="errors?.date" class="text-destructive text-sm">
          {{ errors.date }}
        </p>
      </div>

      <div class="space-y-2">
        <Label for="time" class="flex items-center gap-2">
          <Clock class="text-muted-foreground h-4 w-4" />
          {{ t('forms.render.templates.dateTimeSelect.timeLabel') }}
          <span class="text-destructive">*</span>
        </Label>
        <Input
          id="time"
          v-model="timeValue"
          type="time"
          :disabled="disabled"
          :class="{ 'border-destructive': errors?.time }"
        />
        <p v-if="errors?.time" class="text-destructive text-sm">
          {{ errors.time }}
        </p>
        <p v-if="previewMode" class="text-muted-foreground text-xs">
          {{ t('forms.render.templates.dateTimeSelect.previewNote') }}
        </p>
      </div>

      <div class="space-y-2">
        <Label for="duration" class="flex items-center gap-2">
          <Timer class="text-muted-foreground h-4 w-4" />
          {{ t('forms.render.templates.dateTimeSelect.durationLabel') }}
          <span class="text-destructive">*</span>
        </Label>
        <Select v-model="durationValue" :disabled="disabled">
          <SelectTrigger id="duration" :class="{ 'border-destructive': errors?.duration }">
            <SelectValue
              :placeholder="t('forms.render.templates.dateTimeSelect.durationPlaceholder')"
            />
          </SelectTrigger>
          <SelectContent>
            <SelectItem v-for="option in durationOptions" :key="option.value" :value="option.value">
              {{ option.label }}
            </SelectItem>
          </SelectContent>
        </Select>
        <p v-if="errors?.duration" class="text-destructive text-sm">
          {{ errors.duration }}
        </p>
      </div>
    </CardContent>
  </Card>
</template>
