<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { ShieldX } from 'lucide-vue-next';
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from '@/components/ui/empty';

defineProps<{
  title?: string;
  description?: string;
}>();

const { t } = useI18n();
</script>

<template>
  <Empty class="w-full py-12">
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <ShieldX />
      </EmptyMedia>
      <EmptyTitle>{{ title ?? t('permissions.noAccess.title') }}</EmptyTitle>
      <EmptyDescription>
        {{ description ?? t('permissions.noAccess.description') }}
      </EmptyDescription>
    </EmptyHeader>
  </Empty>
</template>
