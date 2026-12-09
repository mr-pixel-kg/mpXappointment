<script setup lang="ts">
import { useBooking, useSeoMeta } from '#imports';

useBooking();

useSeoMeta({ robots: 'noindex, nofollow' });
</script>

<template>
  <div data-booking-health="ok" />
</template>
