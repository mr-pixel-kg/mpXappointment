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

withDefaults(
  defineProps<{
    showTransparent?: boolean;
  }>(),
  {
    showTransparent: false,
  },
);

const hideHeader = defineModel<boolean>('hideHeader', { required: true });
const transparent = defineModel<boolean>('transparent');
const locale = defineModel<string>('locale', { required: true });
const redirectUrl = defineModel<string>('redirectUrl', { required: true });
</script>

<template>
  <div class="space-y-3">
    <h3 class="text-sm font-medium">
      {{ t('calendars.settings.embedDialog.options.title') }}
    </h3>
    <label class="flex cursor-pointer items-center justify-between rounded-lg border p-3">
      <span class="text-sm">{{ t('calendars.settings.embedDialog.options.hideHeader') }}</span>
      <Switch v-model:model-value="hideHeader" />
    </label>
    <label
      v-if="showTransparent"
      class="flex cursor-pointer items-center justify-between rounded-lg border p-3"
    >
      <span class="text-sm">{{ t('calendars.settings.embedDialog.options.transparent') }}</span>
      <Switch v-model:model-value="transparent" />
    </label>
    <div class="grid grid-cols-2 gap-3">
      <div class="space-y-1.5">
        <Label>{{ t('calendars.settings.embedDialog.options.locale') }}</Label>
        <Select v-model="locale">
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="auto">
              {{
                t('calendars.settings.embedDialog.options.localeAuto')
              }}
            </SelectItem>
            <SelectItem value="en">
              {{
                t('calendars.settings.embedDialog.options.localeEn')
              }}
            </SelectItem>
            <SelectItem value="de">
              {{
                t('calendars.settings.embedDialog.options.localeDe')
              }}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div class="space-y-1.5">
        <Label>{{ t('calendars.settings.embedDialog.options.redirectUrl') }}</Label>
        <Input
          v-model="redirectUrl"
          placeholder="https://..."
        />
      </div>
    </div>
  </div>
</template>
