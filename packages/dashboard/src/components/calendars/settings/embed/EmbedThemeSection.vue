<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const { t } = useI18n();

withDefaults(
  defineProps<{
    showBorderRadius?: boolean;
    showFontFamily?: boolean;
  }>(),
  {
    showBorderRadius: true,
    showFontFamily: true,
  },
);

const primaryColor = defineModel<string>('primaryColor', { required: true });
const borderRadius = defineModel<string>('borderRadius');
const fontFamily = defineModel<string>('fontFamily');
const darkMode = defineModel<string>('darkMode', { required: true });
</script>

<template>
  <div class="space-y-3">
    <h3 class="text-sm font-medium">
      {{ t('calendars.settings.embedDialog.theme.title') }}
    </h3>
    <div class="grid grid-cols-2 gap-3">
      <div class="space-y-1.5">
        <Label>{{ t('calendars.settings.embedDialog.theme.primaryColor') }}</Label>
        <div class="flex gap-2">
          <Input
            v-model="primaryColor"
            type="color"
            class="w-10 p-1"
          />
          <Input
            v-model="primaryColor"
            class="flex-1 font-mono text-xs"
          />
        </div>
      </div>
      <div
        v-if="showBorderRadius"
        class="space-y-1.5"
      >
        <Label>{{ t('calendars.settings.embedDialog.theme.borderRadius') }}</Label>
        <Input
          v-model="borderRadius"
          placeholder="e.g. 12px"
        />
      </div>
    </div>
    <div
      v-if="showFontFamily"
      class="space-y-1.5"
    >
      <Label>{{ t('calendars.settings.embedDialog.theme.fontFamily') }}</Label>
      <Input
        v-model="fontFamily"
        placeholder="e.g. Inter, system-ui, sans-serif"
      />
    </div>
    <div class="space-y-1.5">
      <Label>{{ t('calendars.settings.embedDialog.theme.darkMode') }}</Label>
      <Select v-model="darkMode">
        <SelectTrigger><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="auto">
            {{
              t('calendars.settings.embedDialog.theme.darkModeAuto')
            }}
          </SelectItem>
          <SelectItem value="light">
            {{
              t('calendars.settings.embedDialog.theme.darkModeLight')
            }}
          </SelectItem>
          <SelectItem value="dark">
            {{
              t('calendars.settings.embedDialog.theme.darkModeDark')
            }}
          </SelectItem>
        </SelectContent>
      </Select>
    </div>
  </div>
</template>
