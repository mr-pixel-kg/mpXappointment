<script setup lang="ts">
import { setResponseStatus, showError, useRequestEvent } from '#imports';

if (import.meta.server) {
  setResponseStatus(useRequestEvent()!, 404);
}
showError({ status: 404, statusText: 'Page Not Found' });
</script>

<template>
  <div />
</template>
