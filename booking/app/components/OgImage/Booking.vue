<script setup lang="ts">
const { title, avatarUrl } = defineProps({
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
  avatarUrl: {
    type: String,
    default: '',
  },
});

const siteUrl = useRuntimeConfig().public.siteUrl as string;
const avatarPngUrl = avatarUrl ? `${siteUrl}/api/og-image-proxy.png?u=${btoa(avatarUrl)}` : '';
const initial = title.charAt(0).toUpperCase();
</script>

<template>
  <div class="w-full h-full flex flex-col justify-between p-14 bg-white font-sans text-[#1a1a1a]">
    <div class="flex flex-row items-start">
      <div
        v-if="avatarPngUrl"
        class="flex w-35 h-35 shrink-0 overflow-hidden"
        style="border: 2px solid #e5e5e5; border-radius: 20%;"
      >
        <img
          :src="avatarPngUrl"
          alt=""
          width="140"
          height="140"
          class="w-35 h-35"
        >
      </div>
      <div
        v-else
        class="flex items-center justify-center w-35 h-35 shrink-0 overflow-hidden bg-[#f5f5f5] text-[56px] font-semibold text-[#737373]"
        style="border: 2px solid #e5e5e5; border-radius: 20%;"
      >
        {{ initial }}
      </div>

      <div class="flex flex-col ml-10">
        <div class="flex flex-row items-center">
          <h1 class="m-0 text-[48px] font-bold leading-tight tracking-tight text-[#1a1a1a]">
            {{ title }}
          </h1>
          <div
            v-if="formName"
            class="ml-5 bg-[#f5f5f5] px-3.5 py-1.5 text-[20px] font-medium text-[#737373]"
            style="border: 1px solid #e5e5e5; border-radius: 8px;"
          >
            {{ formName }}
          </div>
        </div>

        <p
          v-if="description"
          class="m-0 mt-4 text-[28px] leading-relaxed text-[#737373]"
        >
          {{ description }}
        </p>
      </div>
    </div>

    <div class="w-full h-1.5 bg-[#1a1a1a]" />
  </div>
</template>
