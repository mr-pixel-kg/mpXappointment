<script setup lang="ts">
import { Plus, Layers, Zap, Calendar, User, Users } from "lucide-vue-next";

import { StepType, FormTemplate } from "@/services/forms.service";
import formsService from "@/services/forms.service";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";

const emit = defineEmits<{
  "add-step": [type: StepType, templateName?: FormTemplate];
}>();

const templateOptions = [
  {
    template: FormTemplate.DATE_TIME_PICKER,
    label: formsService.getTemplateLabel(FormTemplate.DATE_TIME_PICKER),
    icon: Calendar,
    description: "Date and time selection",
  },
  {
    template: FormTemplate.PERSONAL_INFORMATION,
    label: formsService.getTemplateLabel(FormTemplate.PERSONAL_INFORMATION),
    icon: User,
    description: "Contact details form",
  },
  {
    template: FormTemplate.ATTENDEE_MANAGEMENT,
    label: formsService.getTemplateLabel(FormTemplate.ATTENDEE_MANAGEMENT),
    icon: Users,
    description: "Manage additional attendees",
  },
];

function addDynamicStep() {
  emit("add-step", StepType.DYNAMIC);
}

function addTemplateStep(templateName: FormTemplate) {
  emit("add-step", StepType.TEMPLATE, templateName);
}
</script>

<template>
  <div
    class="add-step-header flex items-center justify-between p-4 bg-white border border-gray-200 rounded-lg"
  >
    <div>
      <h3 class="text-lg font-medium text-gray-900">Form Steps</h3>
      <p class="text-sm text-gray-600">
        Add dynamic steps with custom fields or use pre-built templates
      </p>
    </div>

    <div class="flex items-center gap-2">
      <Button @click="addDynamicStep">
        <Plus class="w-4 h-4 mr-2" />
        <Layers class="w-4 h-4 mr-2" />
        Dynamic Step
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <Button variant="outline">
            <Plus class="w-4 h-4 mr-2" />
            <Zap class="w-4 h-4 mr-2" />
            Template Step
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" class="w-64">
          <DropdownMenuLabel>Choose Template</DropdownMenuLabel>
          <DropdownMenuSeparator />

          <DropdownMenuItem
            v-for="option in templateOptions"
            :key="option.template"
            @click="addTemplateStep(option.template)"
          >
            <component :is="option.icon" class="w-4 h-4 mr-3" />
            <div class="flex-1">
              <div class="font-medium">{{ option.label }}</div>
              <div class="text-xs text-gray-500">{{ option.description }}</div>
            </div>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  </div>
</template>
