<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

defineOptions({ inheritAttrs: false });

defineProps<{
  allowed: boolean;
}>();

const { t } = useI18n();
</script>

<template>
  <Button
    v-if="allowed"
    v-bind="$attrs"
  >
    <slot />
  </Button>
  <Tooltip v-else>
    <TooltipTrigger as-child>
      <span
        class="inline-flex w-fit"
        tabindex="0"
      >
        <Button
          v-bind="$attrs"
          disabled
        >
          <slot />
        </Button>
      </span>
    </TooltipTrigger>
    <TooltipContent>
      {{ t('common.permissions.noEditPermission') }}
    </TooltipContent>
  </Tooltip>
</template>
