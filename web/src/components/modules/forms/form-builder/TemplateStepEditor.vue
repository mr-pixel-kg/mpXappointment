<script setup lang="ts">
import { computed } from "vue";
import { Calendar, User, Users } from "lucide-vue-next";

import { FormTemplate } from "@/services/forms.service";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

const props = defineProps<{
  templateName: FormTemplate;
  templateConfig: Record<string, any>;
}>();

const emit = defineEmits<{
  "update:template-config": [config: Record<string, any>];
}>();

const templateIcons = {
  [FormTemplate.DATE_TIME_PICKER]: Calendar,
  [FormTemplate.PERSONAL_INFORMATION]: User,
  [FormTemplate.ATTENDEE_MANAGEMENT]: Users,
};

const templateDescriptions = {
  [FormTemplate.DATE_TIME_PICKER]:
    "Allow users to select a specific date and time for their appointment",
  [FormTemplate.PERSONAL_INFORMATION]:
    "Collect user contact details including name, email, and phone number",
  [FormTemplate.ATTENDEE_MANAGEMENT]:
    "Allow users to add and manage additional attendees for their appointment",
};

function updateConfig(updates: Record<string, any>) {
  emit("update:template-config", { ...props.templateConfig, ...updates });
}

const currentIcon = computed(() => templateIcons[props.templateName]);
const currentDescription = computed(
  () => templateDescriptions[props.templateName],
);
</script>

<template>
  <Card>
    <CardHeader class="pb-4">
      <div class="flex items-center gap-3">
        <component :is="currentIcon" class="w-5 h-5 text-blue-600" />
        <div>
          <CardTitle class="text-base">Template Configuration</CardTitle>
          <CardDescription class="text-sm">
            {{ currentDescription }}
          </CardDescription>
        </div>
      </div>
    </CardHeader>

    <CardContent class="space-y-6">
      <!-- Date Time Picker Configuration -->
      <div
        v-if="templateName === FormTemplate.DATE_TIME_PICKER"
        class="space-y-4"
      >
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="space-y-2">
            <Label for="min-date">Minimum Date</Label>
            <Input
              id="min-date"
              type="date"
              :model-value="templateConfig.minDate || ''"
              @update:model-value="(value) => updateConfig({ minDate: value })"
            />
          </div>

          <div class="space-y-2">
            <Label for="max-date">Maximum Date</Label>
            <Input
              id="max-date"
              type="date"
              :model-value="templateConfig.maxDate || ''"
              @update:model-value="(value) => updateConfig({ maxDate: value })"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="space-y-2">
            <Label for="time-interval">Time Interval (minutes)</Label>
            <Select
              :model-value="String(templateConfig.timeIntervalMinutes || 15)"
              @update:model-value="
                (value) => updateConfig({ timeIntervalMinutes: Number(value) })
              "
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="5">5 minutes</SelectItem>
                <SelectItem value="10">10 minutes</SelectItem>
                <SelectItem value="15">15 minutes</SelectItem>
                <SelectItem value="30">30 minutes</SelectItem>
                <SelectItem value="60">1 hour</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div class="space-y-2 flex items-center justify-between pt-6">
            <Label for="allow-past">Allow Past Dates</Label>
            <Switch
              id="allow-past"
              :checked="templateConfig.allowPastDates || false"
              @update:checked="
                (checked) => updateConfig({ allowPastDates: checked })
              "
            />
          </div>
        </div>

        <div class="space-y-2">
          <Label>Working Hours</Label>
          <div class="grid grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label for="work-start">Start Time</Label>
              <Input
                id="work-start"
                type="time"
                :model-value="templateConfig.workingHours?.start || '09:00'"
                @update:model-value="
                  (value) =>
                    updateConfig({
                      workingHours: {
                        ...templateConfig.workingHours,
                        start: value,
                      },
                    })
                "
              />
            </div>
            <div class="space-y-2">
              <Label for="work-end">End Time</Label>
              <Input
                id="work-end"
                type="time"
                :model-value="templateConfig.workingHours?.end || '17:00'"
                @update:model-value="
                  (value) =>
                    updateConfig({
                      workingHours: {
                        ...templateConfig.workingHours,
                        end: value,
                      },
                    })
                "
              />
            </div>
          </div>
        </div>
      </div>

      <!-- Personal Information Configuration -->
      <div
        v-else-if="templateName === FormTemplate.PERSONAL_INFORMATION"
        class="space-y-4"
      >
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <Label for="require-phone">Require Phone Number</Label>
            <Switch
              id="require-phone"
              :checked="templateConfig.requirePhone || false"
              @update:checked="
                (checked) => updateConfig({ requirePhone: checked })
              "
            />
          </div>

          <div class="flex items-center justify-between">
            <Label for="allow-company">Show Company Field</Label>
            <Switch
              id="allow-company"
              :checked="templateConfig.allowCompanyField || false"
              @update:checked="
                (checked) => updateConfig({ allowCompanyField: checked })
              "
            />
          </div>

          <div class="flex items-center justify-between">
            <Label for="allow-title">Show Job Title Field</Label>
            <Switch
              id="allow-title"
              :checked="templateConfig.allowTitleField || false"
              @update:checked="
                (checked) => updateConfig({ allowTitleField: checked })
              "
            />
          </div>
        </div>

        <div class="space-y-4">
          <div class="space-y-2">
            <Label class="text-sm font-medium">Custom Field Labels</Label>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="space-y-2">
                <Label for="firstName-label">First Name Label</Label>
                <Input
                  id="firstName-label"
                  :model-value="
                    templateConfig.customLabels?.firstName || 'First Name'
                  "
                  placeholder="First Name"
                  @update:model-value="
                    (value) =>
                      updateConfig({
                        customLabels: {
                          ...templateConfig.customLabels,
                          firstName: value,
                        },
                      })
                  "
                />
              </div>

              <div class="space-y-2">
                <Label for="lastName-label">Last Name Label</Label>
                <Input
                  id="lastName-label"
                  :model-value="
                    templateConfig.customLabels?.lastName || 'Last Name'
                  "
                  placeholder="Last Name"
                  @update:model-value="
                    (value) =>
                      updateConfig({
                        customLabels: {
                          ...templateConfig.customLabels,
                          lastName: value,
                        },
                      })
                  "
                />
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="space-y-2">
                <Label for="email-label">Email Label</Label>
                <Input
                  id="email-label"
                  :model-value="
                    templateConfig.customLabels?.email || 'Email Address'
                  "
                  placeholder="Email Address"
                  @update:model-value="
                    (value) =>
                      updateConfig({
                        customLabels: {
                          ...templateConfig.customLabels,
                          email: value,
                        },
                      })
                  "
                />
              </div>

              <div class="space-y-2">
                <Label for="phone-label">Phone Label</Label>
                <Input
                  id="phone-label"
                  :model-value="
                    templateConfig.customLabels?.phone || 'Phone Number'
                  "
                  placeholder="Phone Number"
                  @update:model-value="
                    (value) =>
                      updateConfig({
                        customLabels: {
                          ...templateConfig.customLabels,
                          phone: value,
                        },
                      })
                  "
                />
              </div>
            </div>
          </div>
        </div>

        <div class="space-y-4">
          <div class="space-y-2">
            <Label class="text-sm font-medium">Validation Rules</Label>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="space-y-2">
                <Label for="first-name-max">First Name Max Length</Label>
                <Input
                  id="first-name-max"
                  type="number"
                  min="1"
                  max="100"
                  :model-value="
                    templateConfig.validationRules?.firstNameMaxLength || 50
                  "
                  @update:model-value="
                    (value) =>
                      updateConfig({
                        validationRules: {
                          ...templateConfig.validationRules,
                          firstNameMaxLength: Number(value),
                        },
                      })
                  "
                />
              </div>

              <div class="space-y-2">
                <Label for="last-name-max">Last Name Max Length</Label>
                <Input
                  id="last-name-max"
                  type="number"
                  min="1"
                  max="100"
                  :model-value="
                    templateConfig.validationRules?.lastNameMaxLength || 50
                  "
                  @update:model-value="
                    (value) =>
                      updateConfig({
                        validationRules: {
                          ...templateConfig.validationRules,
                          lastNameMaxLength: Number(value),
                        },
                      })
                  "
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Attendee Management Configuration -->
      <div
        v-else-if="templateName === FormTemplate.ATTENDEE_MANAGEMENT"
        class="space-y-4"
      >
        <div class="space-y-4">
          <div class="space-y-2">
            <Label for="max-attendees">Maximum Attendees</Label>
            <Input
              id="max-attendees"
              type="number"
              min="1"
              max="50"
              :model-value="templateConfig.maxAttendees || 10"
              @update:model-value="
                (value) => updateConfig({ maxAttendees: Number(value) })
              "
            />
            <p class="text-xs text-gray-500">
              Maximum number of attendees allowed (including main contact)
            </p>
          </div>

          <div class="flex items-center justify-between">
            <Label for="require-additional">Require Additional Attendees</Label>
            <Switch
              id="require-additional"
              :checked="templateConfig.requireAdditionalAttendees || false"
              @update:checked="
                (checked) =>
                  updateConfig({ requireAdditionalAttendees: checked })
              "
            />
          </div>

          <div class="flex items-center justify-between">
            <Label for="show-main-label">Show Main Contact Badge</Label>
            <Switch
              id="show-main-label"
              :checked="templateConfig.showMainContactLabel !== false"
              @update:checked="
                (checked) => updateConfig({ showMainContactLabel: checked })
              "
            />
          </div>

          <div class="flex items-center justify-between">
            <Label for="allow-phone-attendees">Allow Phone for Attendees</Label>
            <Switch
              id="allow-phone-attendees"
              :checked="templateConfig.allowPhoneField !== false"
              @update:checked="
                (checked) => updateConfig({ allowPhoneField: checked })
              "
            />
          </div>
        </div>

        <div class="space-y-4">
          <div class="space-y-2">
            <Label class="text-sm font-medium">Custom Labels & Messages</Label>
            <div class="space-y-4">
              <div class="space-y-2">
                <Label for="attendee-title">Step Title</Label>
                <Input
                  id="attendee-title"
                  :model-value="
                    templateConfig.customLabels?.title || 'Manage Attendees'
                  "
                  placeholder="Manage Attendees"
                  @update:model-value="
                    (value) =>
                      updateConfig({
                        customLabels: {
                          ...templateConfig.customLabels,
                          title: value,
                        },
                      })
                  "
                />
              </div>

              <div class="space-y-2">
                <Label for="attendee-description">Step Description</Label>
                <Textarea
                  id="attendee-description"
                  :model-value="
                    templateConfig.customLabels?.description ||
                    'Add additional attendees to this appointment'
                  "
                  placeholder="Add additional attendees to this appointment"
                  rows="2"
                  @update:model-value="
                    (value) =>
                      updateConfig({
                        customLabels: {
                          ...templateConfig.customLabels,
                          description: value,
                        },
                      })
                  "
                />
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div class="space-y-2">
                  <Label for="add-button-text">Add Button Text</Label>
                  <Input
                    id="add-button-text"
                    :model-value="
                      templateConfig.customLabels?.addButtonText ||
                      'Add Another Attendee'
                    "
                    placeholder="Add Another Attendee"
                    @update:model-value="
                      (value) =>
                        updateConfig({
                          customLabels: {
                            ...templateConfig.customLabels,
                            addButtonText: value,
                          },
                        })
                    "
                  />
                </div>

                <div class="space-y-2">
                  <Label for="main-contact-label">Main Contact Label</Label>
                  <Input
                    id="main-contact-label"
                    :model-value="
                      templateConfig.customLabels?.mainContactLabel ||
                      'Main Contact'
                    "
                    placeholder="Main Contact"
                    @update:model-value="
                      (value) =>
                        updateConfig({
                          customLabels: {
                            ...templateConfig.customLabels,
                            mainContactLabel: value,
                          },
                        })
                    "
                  />
                </div>
              </div>

              <div class="space-y-2">
                <Label for="no-attendees-message"
                  >No Additional Attendees Message</Label
                >
                <Textarea
                  id="no-attendees-message"
                  :model-value="
                    templateConfig.customLabels?.noAttendeesMessage ||
                    'No additional attendees added yet.'
                  "
                  placeholder="No additional attendees added yet."
                  rows="2"
                  @update:model-value="
                    (value) =>
                      updateConfig({
                        customLabels: {
                          ...templateConfig.customLabels,
                          noAttendeesMessage: value,
                        },
                      })
                  "
                />
              </div>
            </div>
          </div>
        </div>

        <div class="space-y-4">
          <div class="space-y-2">
            <Label class="text-sm font-medium">Validation Rules</Label>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="space-y-2">
                <Label for="attendee-first-name-max"
                  >First Name Max Length</Label
                >
                <Input
                  id="attendee-first-name-max"
                  type="number"
                  min="1"
                  max="100"
                  :model-value="
                    templateConfig.validationRules?.firstNameMaxLength || 50
                  "
                  @update:model-value="
                    (value) =>
                      updateConfig({
                        validationRules: {
                          ...templateConfig.validationRules,
                          firstNameMaxLength: Number(value),
                        },
                      })
                  "
                />
              </div>

              <div class="space-y-2">
                <Label for="attendee-last-name-max">Last Name Max Length</Label>
                <Input
                  id="attendee-last-name-max"
                  type="number"
                  min="1"
                  max="100"
                  :model-value="
                    templateConfig.validationRules?.lastNameMaxLength || 50
                  "
                  @update:model-value="
                    (value) =>
                      updateConfig({
                        validationRules: {
                          ...templateConfig.validationRules,
                          lastNameMaxLength: Number(value),
                        },
                      })
                  "
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Generic Configuration for unknown templates -->
      <div v-else class="space-y-4">
        <div class="text-center py-6 text-gray-500">
          <component
            :is="currentIcon"
            class="w-8 h-8 mx-auto mb-2 opacity-50"
          />
          <p class="text-sm">
            Configuration options for this template will be available soon.
          </p>
        </div>
      </div>
    </CardContent>
  </Card>
</template>
