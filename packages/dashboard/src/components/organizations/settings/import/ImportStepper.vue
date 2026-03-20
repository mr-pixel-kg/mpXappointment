<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Check, FileUp, Eye, Import, ClipboardCheck } from 'lucide-vue-next';
import {
  Stepper,
  StepperDescription,
  StepperItem,
  StepperIndicator,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from '@/components/ui/stepper';
import type { ImportStep } from '@/types';

const props = defineProps<{
  currentStep: ImportStep;
}>();

const { t } = useI18n();

const steps = [
  {
    step: 1,
    value: 'select' as ImportStep,
    titleKey: 'bulk.import.steps.select',
    descKey: 'bulk.import.steps.selectDesc',
    icon: FileUp,
  },
  {
    step: 2,
    value: 'preview' as ImportStep,
    titleKey: 'bulk.import.steps.preview',
    descKey: 'bulk.import.steps.previewDesc',
    icon: Eye,
  },
  {
    step: 3,
    value: 'import' as ImportStep,
    titleKey: 'bulk.import.steps.import',
    descKey: 'bulk.import.steps.importDesc',
    icon: Import,
  },
  {
    step: 4,
    value: 'results' as ImportStep,
    titleKey: 'bulk.import.steps.results',
    descKey: 'bulk.import.steps.resultsDesc',
    icon: ClipboardCheck,
  },
];

const stepIndex = computed(() => {
  const idx = steps.findIndex((s) => s.value === props.currentStep);
  return idx >= 0 ? idx + 1 : 1;
});
</script>

<template>
  <Stepper
    :model-value="stepIndex"
    class="mb-8 flex w-full items-start gap-2"
  >
    <StepperItem
      v-for="item in steps"
      :key="item.step"
      :step="item.step"
      class="relative flex w-full flex-col items-center justify-center"
    >
      <StepperTrigger>
        <StepperIndicator
          class="border-border group-data-[state=active]:border-primary group-data-[state=completed]:border-accent border"
        >
          <Check
            v-if="stepIndex > item.step"
            class="h-4 w-4"
          />
          <component
            :is="item.icon"
            v-else
            class="h-4 w-4"
          />
        </StepperIndicator>
      </StepperTrigger>
      <StepperSeparator
        v-if="item.step !== steps[steps.length - 1]?.step"
        class="bg-muted group-data-[state=completed]:bg-primary absolute top-5 right-[calc(-50%+10px)] left-[calc(50%+20px)] block h-0.5 shrink-0 rounded-full"
      />
      <div class="flex flex-col items-center text-center">
        <StepperTitle>{{ t(item.titleKey) }}</StepperTitle>
        <StepperDescription class="hidden sm:block">
          {{ t(item.descKey) }}
        </StepperDescription>
      </div>
    </StepperItem>
  </Stepper>
</template>
