<script setup lang="ts">
import { Layers, Zap, Calendar, User } from "lucide-vue-next";

import { StepTemplateType, TemplateInfo } from "@/services/forms.service";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";

interface Props {
  templates: readonly TemplateInfo[];
}

defineProps<Props>();

const emit = defineEmits<{
  "add-step": [template?: StepTemplateType];
}>();

const templateIcons: Record<StepTemplateType, any> = {
  [StepTemplateType.DATE_TIME_SELECT]: Calendar,
  [StepTemplateType.CONTACT_INFO]: User,
};

function addDynamicStep() {
  emit("add-step");
}

function addTemplateStep(template: StepTemplateType) {
  emit("add-step", template);
}
</script>

<template>
  <div class="border-b bg-muted/20 p-4">
    <div
      class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
    >
      <div>
        <h3 class="text-lg font-medium">Form Steps</h3>
        <p class="text-sm text-muted-foreground mt-1">
          Add custom steps or use templates
        </p>
      </div>

      <div class="flex flex-col gap-2">
        <Button size="sm" class="gap-1.5" @click="addDynamicStep">
          <Layers class="w-4 h-4" />
          <span>Custom Step</span>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button variant="outline" size="sm" class="gap-1.5">
              <Zap class="w-4 h-4" />
              <span>Template</span>
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" class="w-64">
            <DropdownMenuLabel>Choose Template</DropdownMenuLabel>
            <DropdownMenuSeparator />

            <DropdownMenuItem
              v-for="template in templates"
              :key="template.id"
              class="gap-3"
              @click="addTemplateStep(template.id)"
            >
              <component
                :is="templateIcons[template.id]"
                class="w-4 h-4 flex-shrink-0"
              />
              <div class="flex-1 min-w-0">
                <div class="font-medium">{{ template.name }}</div>
                <div class="text-xs text-muted-foreground">
                  {{ template.description }}
                </div>
              </div>
            </DropdownMenuItem>

            <div
              v-if="templates.length === 0"
              class="px-2 py-6 text-sm text-center text-muted-foreground"
            >
              No templates available
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  </div>
</template>
