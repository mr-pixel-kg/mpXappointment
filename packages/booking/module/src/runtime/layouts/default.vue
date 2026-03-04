<script setup lang="ts"></script>
<template>
  <div class="bg-background text-foreground min-h-svh">
    <div class="mx-auto px-4 py-8">
      <slot />
    </div>
  </div>
  <VersionBadge class="fixed right-4 bottom-4 z-50" />
</template>
