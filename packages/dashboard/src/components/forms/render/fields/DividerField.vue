<script setup lang="ts">
import { Separator } from '@/components/ui/separator';
import type { FormField } from '@/types';

defineProps<{
  field: FormField;
}>();
</script>

<template>
  <Separator class="my-4" />
</template>
