<script setup lang="ts">
import { computed } from "vue";
import { Zap } from "lucide-vue-next";

import { getStepConfigComponent } from "./step-configs";

import { StepTemplateType, FormStep } from "@/services/forms.service";
import formsService from "@/services/forms.service";
import { Card, CardContent } from "@/components/ui/card";

interface Props {
  step: FormStep;
  template: StepTemplateType;
  config: Record<string, any>;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  "update-config": [config: Record<string, any>];
}>();

const templateName = computed(() =>
  formsService.getTemplateLabel(props.template),
);

const configComponent = computed(() => getStepConfigComponent(props.template));

function updateConfig(config: Record<string, any>) {
  emit("update-config", config);
}
</script>

<template>
  <div class="h-full overflow-y-auto">
    <div class="p-4 lg:p-6 space-y-6">
      <div class="flex items-center gap-3 pb-4 border-b">
        <div
          class="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center flex-shrink-0"
        >
          <Zap class="w-4 h-4 text-amber-600" />
        </div>
        <div class="min-w-0">
          <h2 class="text-base lg:text-lg font-medium">{{ templateName }}</h2>
          <p class="text-sm text-muted-foreground">Template Configuration</p>
        </div>
      </div>

      <component
        :is="configComponent"
        v-if="configComponent"
        :step="step"
        :template="template"
        :config="config"
        @update-config="updateConfig"
      />

      <Card v-else>
        <CardContent class="p-6 text-center">
          <Zap class="mx-auto h-8 w-8 text-muted-foreground/40" />
          <h3 class="mt-2 text-sm font-medium">Template Configuration</h3>
          <p class="text-sm text-muted-foreground">
            Configuration options for this template are not yet available.
          </p>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
