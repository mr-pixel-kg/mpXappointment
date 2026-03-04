<script setup lang="ts">
defineProps({
  title: {
    type: String,
    default: 'Book an Appointment',
  },
  description: {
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
  <div class="flex h-full w-full flex-col justify-between bg-white p-14 font-sans text-[#1a1a1a]">
    <div class="flex flex-col">
      <div class="flex flex-row items-center">
        <h1 class="m-0 text-[48px] leading-tight font-bold tracking-tight text-[#1a1a1a]">
          {{ title }}
        </h1>
        <div
          v-if="formName"
          class="ml-5 bg-[#f5f5f5] px-3.5 py-1.5 text-[20px] font-medium text-[#737373]"
          style="border: 1px solid #e5e5e5; border-radius: 8px"
        >
          {{ formName }}
        </div>
      </div>

      <p v-if="description" class="m-0 mt-4 text-[28px] leading-relaxed text-[#737373]">
        {{ description }}
      </p>
    </div>

    <div class="h-1.5 w-full bg-[#1a1a1a]" />
  </div>
</template>
