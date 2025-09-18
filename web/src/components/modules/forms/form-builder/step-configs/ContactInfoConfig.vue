<script setup lang="ts">
import { computed } from "vue";

import { StepTemplateType } from "@/services/forms.service";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

interface ContactInfoConfig {
  title?: string;
  description?: string;
  includePhone?: boolean;
  requirePhone?: boolean;
  includeNote?: boolean;
  requireNote?: boolean;
  includeEmail?: boolean;
  includePreferences?: boolean;
}

interface Props {
  template: StepTemplateType;
  config: ContactInfoConfig;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  "update-config": [config: ContactInfoConfig];
}>();

const includePhone = computed(() => props.config.includePhone ?? true);
const requirePhone = computed(() => props.config.requirePhone ?? true);
const includeNote = computed(() => props.config.includeNote ?? false);
const requireNote = computed(() => props.config.requireNote ?? false);

function updateConfig(key: keyof ContactInfoConfig, value: any) {
  emit("update-config", { ...props.config, [key]: value });
}

function handleIncludePhone(value: boolean) {
  const updates = { ...props.config, includePhone: value };
  if (!value) {
    updates.requirePhone = false;
  }
  emit("update-config", updates);
}

function handleIncludeNote(value: boolean) {
  const updates = { ...props.config, includeNote: value };
  if (!value) {
    updates.requireNote = false;
  }
  emit("update-config", updates);
}

function handleRequirePhone(value: boolean) {
  updateConfig("requirePhone", value);
}

function handleRequireNote(value: boolean) {
  updateConfig("requireNote", value);
}
</script>

<template>
  <div class="space-y-4">
    <h3 class="text-base font-medium">Contact Information Settings</h3>

    <!-- Title and Description -->
    <div class="space-y-2">
      <Label for="step-title">Step Title</Label>
      <Input
        id="step-title"
        :model-value="config.title || 'Contact Information'"
        placeholder="Contact Information"
        @update:model-value="(value) => updateConfig('title', value)"
      />
    </div>

    <div class="space-y-2">
      <Label for="step-description">Step Description</Label>
      <Textarea
        id="step-description"
        :model-value="config.description || 'How can we reach you?'"
        placeholder="How can we reach you?"
        rows="2"
        @update:model-value="(value) => updateConfig('description', value)"
      />
    </div>

    <!-- Field Toggles -->
    <div class="space-y-3">
      <!-- Phone Field -->
      <div class="flex items-center justify-between p-3 border rounded-lg">
        <div>
          <Label>Phone</Label>
          <p class="text-sm text-muted-foreground">Phone number field</p>
        </div>
        <div class="flex items-center gap-4">
          <div class="flex items-center gap-2">
            <Label class="text-sm font-normal">Required</Label>
            <Switch
              :model-value="requirePhone"
              :disabled="!includePhone"
              @update:model-value="handleRequirePhone"
            />
          </div>
          <div class="flex items-center gap-2">
            <Label class="text-sm font-normal">Include</Label>
            <Switch
              :model-value="includePhone"
              @update:model-value="handleIncludePhone"
            />
          </div>
        </div>
      </div>

      <div class="flex items-center justify-between p-3 border rounded-lg">
        <div>
          <Label>Contact Preferences</Label>
          <p class="text-sm text-muted-foreground">Preferred contact method</p>
        </div>
        <div class="flex items-center gap-4">
          <div class="flex items-center gap-2">
            <Label class="text-sm font-normal">Required</Label>
            <Switch
              :model-value="requireNote"
              :disabled="!includeNote"
              @update:model-value="handleRequireNote"
            />
          </div>
          <div class="flex items-center gap-2">
            <Label class="text-sm font-normal">Include</Label>
            <Switch
              :model-value="includeNote"
              @update:model-value="handleIncludeNote"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
