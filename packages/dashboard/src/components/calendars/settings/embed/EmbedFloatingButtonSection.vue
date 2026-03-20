<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const { t } = useI18n();

const buttonText = defineModel<string>('buttonText', { required: true });
const buttonColor = defineModel<string>('buttonColor', { required: true });
const buttonTextColor = defineModel<string>('buttonTextColor', { required: true });
const buttonIcon = defineModel<boolean>('buttonIcon', { required: true });
const buttonPosition = defineModel<string>('buttonPosition', { required: true });
</script>

<template>
  <div class="space-y-3">
    <h3 class="text-sm font-medium">
      {{ t('calendars.settings.embedDialog.floating.title') }}
    </h3>
    <div class="grid grid-cols-2 gap-3">
      <div class="space-y-1.5">
        <Label>{{ t('calendars.settings.embedDialog.floating.buttonText') }}</Label>
        <Input v-model="buttonText" />
      </div>
      <div class="space-y-1.5">
        <Label>{{ t('calendars.settings.embedDialog.floating.buttonColor') }}</Label>
        <div class="flex gap-2">
          <Input
            v-model="buttonColor"
            type="color"
            class="w-10 p-1"
          />
          <Input
            v-model="buttonColor"
            class="flex-1 font-mono text-xs"
          />
        </div>
      </div>
    </div>
    <div class="space-y-1.5">
      <Label>{{ t('calendars.settings.embedDialog.floating.buttonTextColor') }}</Label>
      <div class="flex gap-2">
        <Input
          v-model="buttonTextColor"
          type="color"
          class="w-10 p-1"
        />
        <Input
          v-model="buttonTextColor"
          class="flex-1 font-mono text-xs"
        />
      </div>
    </div>
    <label class="flex cursor-pointer items-center justify-between rounded-lg border p-3">
      <span class="text-sm">{{ t('calendars.settings.embedDialog.floating.buttonIcon') }}</span>
      <Switch v-model:model-value="buttonIcon" />
    </label>
    <div class="space-y-1.5">
      <Label>{{ t('calendars.settings.embedDialog.floating.position') }}</Label>
      <Select v-model="buttonPosition">
        <SelectTrigger><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="bottom-right">
            {{
              t('calendars.settings.embedDialog.floating.bottomRight')
            }}
          </SelectItem>
          <SelectItem value="bottom-left">
            {{
              t('calendars.settings.embedDialog.floating.bottomLeft')
            }}
          </SelectItem>
        </SelectContent>
      </Select>
    </div>
  </div>
</template>
