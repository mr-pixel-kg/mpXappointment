<script setup lang="ts">
import type { Component } from 'vue';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

defineProps<{
  icon: Component;
  title: string;
  value: string | number;
  subtitle: string;
  loading?: boolean;
}>();
</script>

<template>
  <Card>
    <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle class="text-sm font-medium">
        {{ title }}
      </CardTitle>
      <component
        :is="icon"
        class="text-muted-foreground h-4 w-4"
      />
    </CardHeader>
    <CardContent>
      <div
        v-if="loading"
        class="space-y-2"
      >
        <Skeleton class="h-7 w-16" />
        <Skeleton class="h-4 w-24" />
      </div>
      <template v-else>
        <div class="text-2xl font-bold">
          {{ value }}
        </div>
        <p class="text-muted-foreground text-xs">
          {{ subtitle }}
        </p>
      </template>
    </CardContent>
  </Card>
</template>
