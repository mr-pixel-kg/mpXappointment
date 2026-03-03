<script setup lang="ts">
defineProps<{
  calendar: {
    name: string;
    description?: string | null;
    avatarUrl?: string | null;
  };
}>();
</script>

<template>
  <header class="mb-6 text-center">
    <Avatar v-if="calendar.avatarUrl" class="mx-auto mb-3 size-48">
      <AvatarImage :src="calendar.avatarUrl" :alt="calendar.name" />
      <AvatarFallback>{{ calendar.name.slice(0, 2).toUpperCase() }}</AvatarFallback>
    </Avatar>
    <h1 class="text-2xl font-bold">{{ calendar.name }}</h1>
    <p v-if="calendar.description" class="text-muted-foreground mt-1">
      {{ calendar.description }}
    </p>
  </header>
</template>
