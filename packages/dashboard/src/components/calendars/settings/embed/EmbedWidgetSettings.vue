<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import EmbedThemeSection from './EmbedThemeSection.vue';

const { t } = useI18n();

const primaryColor = defineModel<string>('primaryColor', { required: true });
const darkMode = defineModel<string>('darkMode', { required: true });
const widgetButtonText = defineModel<string>('widgetButtonText', { required: true });
</script>

<template>
  <EmbedThemeSection
    v-model:primary-color="primaryColor"
    v-model:dark-mode="darkMode"
    :show-border-radius="false"
    :show-font-family="false"
  />
  <Separator />
  <div class="space-y-3">
    <h3 class="text-sm font-medium">
      {{ t('calendars.settings.embedDialog.options.title') }}
    </h3>
    <div class="space-y-1.5">
      <Label>{{ t('calendars.settings.embedDialog.widget.buttonText') }}</Label>
      <Input
        v-model="widgetButtonText"
        placeholder="Book Now"
      />
    </div>
  </div>
</template>
