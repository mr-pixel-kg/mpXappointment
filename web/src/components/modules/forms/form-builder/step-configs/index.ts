import { Component } from "vue";

import DateTimeSelectConfig from "./DateTimeSelectConfig.vue";
import ContactInfoConfig from "./ContactInfoConfig.vue";

import { StepTemplateType } from "@/services/forms.service";

export interface StepConfigComponent {
  component: Component;
  name: string;
  description: string;
}

export const stepConfigRegistry: Record<StepTemplateType, StepConfigComponent> =
  {
    [StepTemplateType.DATE_TIME_SELECT]: {
      component: DateTimeSelectConfig,
      name: "Date & Time Selection",
      description: "Configure date and time selection options",
    },
    [StepTemplateType.CONTACT_INFO]: {
      component: ContactInfoConfig,
      name: "Contact Information",
      description: "Configure contact information collection settings",
    },
  };

export function getStepConfigComponent(
  templateType: StepTemplateType,
): Component | null {
  const config = stepConfigRegistry[templateType];
  return config?.component || null;
}

export function getStepConfigInfo(
  templateType: StepTemplateType,
): StepConfigComponent | null {
  return stepConfigRegistry[templateType] || null;
}

export default stepConfigRegistry;
