<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { RouterLink, type RouteLocationRaw } from 'vue-router';
import { ArrowLeft } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';

const props = defineProps<{
  to: RouteLocationRaw;
}>();

const { t } = useI18n();
</script>

<template>
  <Button
    as-child
    variant="ghost"
    size="icon"
    :aria-label="t('common.actions.back')"
    :title="t('common.actions.back')"
  >
    <RouterLink :to="props.to">
      <ArrowLeft class="h-4 w-4" />
    </RouterLink>
  </Button>
</template>
