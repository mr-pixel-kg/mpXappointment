<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const { t } = useI18n();
</script>

<template>
  <Card class="border-destructive/40">
    <CardHeader>
      <CardTitle class="text-destructive">
        {{ t('common.dangerZone') }}
      </CardTitle>
    </CardHeader>
    <CardContent class="divide-y">
      <slot />
    </CardContent>
  </Card>
</template>
