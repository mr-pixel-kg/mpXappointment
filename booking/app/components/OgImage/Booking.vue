<script setup lang="ts">
defineProps({
  title: {
    type: String,
    default: 'Book an Appointment',
  },
  description: {
    type: String,
    default: 'Online appointment booking',
  },
  calendarName: {
    type: String,
    default: '',
  },
  formName: {
    type: String,
    default: '',
  },
});
</script>

<template>
  <div
    class="flex flex-row h-full w-full items-start rounded-2xl border border-neutral-200 bg-white p-16 text-neutral-900 shadow-sm"
  >
    <div
      class="flex h-72 w-72 shrink-0 items-center justify-center rounded-2xl border border-neutral-200 bg-neutral-100 text-neutral-400"
    >
      <span class="text-xl font-medium">Image</span>
    </div>

    <div class="ml-16 flex max-w-4xl flex-col">
      <h1
        class="m-0 text-[64px] leading-tight font-bold tracking-tight"
        style="line-clamp: 2; text-overflow: ellipsis"
      >
        {{ title }}
      </h1>

      <p
        v-if="description"
        class="m-0 mt-6 text-[30px] text-neutral-600"
        style="line-clamp: 2; text-overflow: ellipsis"
      >
        {{ description }}
      </p>
    </div>
  </div>
</template>
