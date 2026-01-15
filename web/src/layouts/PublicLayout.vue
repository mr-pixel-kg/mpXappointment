<script setup lang="ts">
import { RouterView } from 'vue-router';
</script>

<template>
  <div class="bg-background text-foreground min-h-svh">
    <div class="container mx-auto px-4 py-8">
      <RouterView />
    </div>
  </div>
</template>
