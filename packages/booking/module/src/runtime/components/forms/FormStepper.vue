<script setup lang="ts">
import { onMounted, ref, useI18n, type FormStep } from '#imports';
import { Check } from 'lucide-vue-next';

const { t } = useI18n();

const props = defineProps<{
  steps: FormStep[];
  currentStep: number;
  allowNavigation?: boolean;
}>();

const emit = defineEmits<{
  'update:currentStep': [step: number];
}>();

const hydrated = ref(false);
onMounted(() => {
  hydrated.value = true;
});

function handleStepClick(stepIndex: number) {
  if (props.allowNavigation) {
    emit('update:currentStep', stepIndex);
  }
}

function getStepState(index: number): 'completed' | 'current' | 'upcoming' {
  if (!hydrated.value) return index === 0 ? 'current' : 'upcoming';
  if (index < props.currentStep) return 'completed';
  if (index === props.currentStep) return 'current';
  return 'upcoming';
}
</script>

<template>
  <nav
    v-if="steps.length > 1"
    :aria-label="t('forms.render.navigation.steps')"
    class="flex w-full items-center gap-2"
  >
    <template v-for="(step, index) in steps" :key="step.id">
      <div
        class="flex w-24 shrink-0 flex-col items-center gap-2 sm:w-40"
        :class="{ 'cursor-pointer': allowNavigation }"
        :role="allowNavigation ? 'button' : undefined"
        :tabindex="allowNavigation ? 0 : undefined"
        :aria-current="getStepState(index) === 'current' ? 'step' : undefined"
        @click="handleStepClick(index)"
        @keydown.enter="handleStepClick(index)"
        @keydown.space.prevent="handleStepClick(index)"
      >
        <div
          class="flex h-10 w-10 items-center justify-center rounded-full border-2 transition-colors"
          :class="{
            'bg-primary border-primary text-primary-foreground':
              getStepState(index) === 'completed' || getStepState(index) === 'current',
            'border-muted-foreground/30 text-muted-foreground bg-background':
              getStepState(index) === 'upcoming',
          }"
        >
          <Check v-if="getStepState(index) === 'completed'" class="h-5 w-5" />
          <span v-else class="text-sm font-medium">{{ index + 1 }}</span>
        </div>

        <span
          class="line-clamp-2 text-center text-sm font-medium"
          :class="{
            'text-foreground': getStepState(index) !== 'upcoming',
            'text-muted-foreground': getStepState(index) === 'upcoming',
          }"
        >
          {{ step.title || t('forms.render.navigation.stepFallback', { number: index + 1 }) }}
        </span>
      </div>

      <div
        v-if="index < steps.length - 1"
        class="-mt-6 h-0.5 flex-1"
        :class="{
          'bg-primary': hydrated && index < currentStep,
          'bg-muted-foreground/30': !hydrated || index >= currentStep,
        }"
      />
    </template>
  </nav>
</template>
