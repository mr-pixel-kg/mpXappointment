<template>
  <div class="flex min-h-screen flex-col items-center justify-center">
    <h1 class="mb-4 text-6xl font-bold text-gray-300">404</h1>
    <p class="mb-8 text-xl text-gray-600">Page not found</p>
    <RouterLink to="/" class="text-blue-500 hover:underline"> Go back home </RouterLink>
  </div>
</template>

<script setup lang="ts">
import { RouterLink } from 'vue-router';
</script>
