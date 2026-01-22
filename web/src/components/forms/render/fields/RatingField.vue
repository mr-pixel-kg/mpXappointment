<script setup lang="ts">
import { computed } from 'vue';
import { Star, Smile, Meh, Frown } from 'lucide-vue-next';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import type { FormField } from '@/types';

const props = defineProps<{
  field: FormField;
  modelValue?: number | null;
  error?: string;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: number | null];
}>();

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
</script>

<template>
  <div class="space-y-2">
    <Label class="flex items-center gap-1">
      {{ field.label }}
      <span v-if="field.required" class="text-destructive">*</span>
    </Label>

    <div class="flex gap-1">
      <template v-if="rateType === 'stars'">
        <Button
          v-for="rating in ratingItems"
          :key="rating"
          type="button"
          variant="ghost"
          size="icon"
          :disabled="disabled"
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
          :disabled="disabled"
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
          :disabled="disabled"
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

    <p v-if="field.description" class="text-muted-foreground text-sm">
      {{ field.description }}
    </p>
    <p v-if="error" class="text-destructive text-sm">
      {{ error }}
    </p>
  </div>
</template>
