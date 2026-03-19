<script setup lang="ts">
import { Separator } from '@/components/ui/separator';
import EmbedThemeSection from './EmbedThemeSection.vue';
import EmbedOptionsSection from './EmbedOptionsSection.vue';
import EmbedFloatingButtonSection from './EmbedFloatingButtonSection.vue';

const primaryColor = defineModel<string>('primaryColor', { required: true });
const borderRadius = defineModel<string>('borderRadius', { required: true });
const fontFamily = defineModel<string>('fontFamily', { required: true });
const darkMode = defineModel<string>('darkMode', { required: true });
const hideHeader = defineModel<boolean>('hideHeader', { required: true });
const transparent = defineModel<boolean>('transparent', { required: true });
const locale = defineModel<string>('locale', { required: true });
const redirectUrl = defineModel<string>('redirectUrl', { required: true });
const buttonText = defineModel<string>('buttonText', { required: true });
const buttonColor = defineModel<string>('buttonColor', { required: true });
const buttonTextColor = defineModel<string>('buttonTextColor', { required: true });
const buttonIcon = defineModel<boolean>('buttonIcon', { required: true });
const buttonPosition = defineModel<string>('buttonPosition', { required: true });
</script>

<template>
  <EmbedFloatingButtonSection
    v-model:button-text="buttonText"
    v-model:button-color="buttonColor"
    v-model:button-text-color="buttonTextColor"
    v-model:button-icon="buttonIcon"
    v-model:button-position="buttonPosition"
  />
  <Separator />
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
  />
</template>
