<script setup lang="ts">
import { StepTemplateType } from "@/services/forms.service";

interface Props {
  template: StepTemplateType;
  config: Record<string, any>;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  "update-config": [config: Record<string, any>];
}>();

function updateConfig(key: string, value: string | number | boolean) {
  emit("update-config", { ...props.config, [key]: value });
}

defineExpose({
  updateConfig,
});
</script>

<template>
  <div class="step-config-base">
    <!-- Child components will override this -->
    <slot :config="config" :update-config="updateConfig" />
  </div>
</template>
