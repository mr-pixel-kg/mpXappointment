<script setup lang="ts">
import { showError, setResponseStatus, useRequestEvent } from '#imports';

if (import.meta.server) {
  setResponseStatus(useRequestEvent()!, 404);
}
showError({ statusCode: 404, statusMessage: 'Page Not Found' });
</script>

<template>
  <div />
</template>
