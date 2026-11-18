<script setup lang="ts">
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';
</script>

<template>
  <Card>
    <CardContent class="space-y-6">
      <div
        v-for="i in 3"
        :key="i"
        class="space-y-2"
      >
        <Skeleton class="h-4 w-24" />
        <Skeleton class="h-9 w-full" />
      </div>
      <div class="flex justify-end">
        <Skeleton class="h-9 w-28" />
      </div>
    </CardContent>
  </Card>
</template>
