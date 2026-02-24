<script setup lang="ts">
import { computed } from 'vue';
import { Star, Smile, Meh, Frown } from 'lucide-vue-next';
import { Button } from '~/components/ui/button';
import type { FormField } from '~/types';
import BaseInputField from './BaseInputField.vue';

const props = defineProps<{
  field: FormField;
  modelValue?: number | null;
  error?: string;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: number | null];
}>();

const { t } = useI18n();

const value = computed({
  get: () => props.modelValue ?? null,
  set: (val) => emit('update:modelValue', val),
});

const rateMin = computed(() => props.field.rateMin ?? 1);
const rateMax = computed(() => props.field.rateMax ?? 5);
const rateType = computed(() => props.field.rateType ?? 'stars');

const ratingItems = computed(() => {
  const items = [];
  for (let i = rateMin.value; i <= rateMax.value; i++) {
    items.push(i);
  }
  return items;
});

function getSmileyIcon(rating: number, total: number) {
  const ratio = (rating - rateMin.value) / (total - rateMin.value);
  if (ratio <= 0.33) return Frown;
  if (ratio <= 0.66) return Meh;
  return Smile;
}

function getRatingAriaLabel(rating: number): string {
  return t('forms.render.fields.rating.ariaLabel', { rating, max: rateMax.value });
}
</script>

<template>
  <BaseInputField :field="field" :error="error" :disabled="disabled">
    <template #default="{ disabled: isDisabled }">
      <div class="flex gap-1" role="radiogroup" :aria-label="field.label">
        <template v-if="rateType === 'stars'">
          <Button
            v-for="rating in ratingItems"
            :key="rating"
            type="button"
            variant="ghost"
            size="icon"
            :disabled="isDisabled"
            :aria-label="getRatingAriaLabel(rating)"
            :aria-checked="value === rating"
            role="radio"
            class="h-8 w-8"
            @click="value = rating"
          >
            <Star
              class="h-5 w-5"
              :class="
                value !== null && rating <= value
                  ? 'fill-yellow-400 text-yellow-400'
                  : 'text-muted-foreground'
              "
            />
          </Button>
        </template>

        <template v-else-if="rateType === 'numbers'">
          <Button
            v-for="rating in ratingItems"
            :key="rating"
            type="button"
            :variant="value === rating ? 'default' : 'outline'"
            size="sm"
            :disabled="isDisabled"
            :aria-label="getRatingAriaLabel(rating)"
            :aria-checked="value === rating"
            role="radio"
            class="h-8 w-8"
            @click="value = rating"
          >
            {{ rating }}
          </Button>
        </template>

        <template v-else-if="rateType === 'smileys'">
          <Button
            v-for="rating in ratingItems"
            :key="rating"
            type="button"
            variant="ghost"
            size="icon"
            :disabled="isDisabled"
            :aria-label="getRatingAriaLabel(rating)"
            :aria-checked="value === rating"
            role="radio"
            class="h-8 w-8"
            @click="value = rating"
          >
            <component
              :is="getSmileyIcon(rating, rateMax)"
              class="h-5 w-5"
              :class="value === rating ? 'text-primary' : 'text-muted-foreground'"
            />
          </Button>
        </template>
      </div>
    </template>
  </BaseInputField>
</template>
