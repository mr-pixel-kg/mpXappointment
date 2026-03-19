<script setup lang="ts">
import { Separator } from '@/components/ui/separator';
import EmbedThemeSection from './EmbedThemeSection.vue';
import EmbedOptionsSection from './EmbedOptionsSection.vue';

const primaryColor = defineModel<string>('primaryColor', { required: true });
const borderRadius = defineModel<string>('borderRadius', { required: true });
const fontFamily = defineModel<string>('fontFamily', { required: true });
const darkMode = defineModel<string>('darkMode', { required: true });
const hideHeader = defineModel<boolean>('hideHeader', { required: true });
const transparent = defineModel<boolean>('transparent', { required: true });
const locale = defineModel<string>('locale', { required: true });
const redirectUrl = defineModel<string>('redirectUrl', { required: true });
</script>

<template>
  <EmbedThemeSection
    v-model:primary-color="primaryColor"
    v-model:border-radius="borderRadius"
    v-model:font-family="fontFamily"
    v-model:dark-mode="darkMode"
  />
  <Separator />
  <EmbedOptionsSection
    v-model:hide-header="hideHeader"
    v-model:transparent="transparent"
    v-model:locale="locale"
    v-model:redirect-url="redirectUrl"
    :show-transparent="true"
  />
</template>
