<template>
  <Dialog :open="open" @update:open="$emit('close')">
    <DialogContent class="!max-w-5xl w-full max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>
          {{ isEditing ? "Edit Calendar Plugin" : "Add Calendar Plugin" }}
        </DialogTitle>
        <DialogDescription>
          {{
            isEditing
              ? `Update calendar-level configuration for ${formatPluginName(pluginConfig?.pluginName || "")}`
              : "Configure a plugin for this specific calendar"
          }}
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-6">
        <div v-if="!isEditing" class="space-y-4">
          <Label>Select Plugin</Label>
          <div class="grid grid-cols-1 gap-3">
            <Card
              v-for="plugin in availablePlugins"
              :key="plugin.name"
              :class="[
                'cursor-pointer',
                selectedPlugin?.name === plugin.name
                  ? 'ring-2 ring-primary border-primary'
                  : 'hover:border-primary/50',
              ]"
              @click="selectPlugin(plugin)"
            >
              <CardContent class="p-4">
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-3">
                    <div class="p-2 bg-primary/10 rounded-lg">
                      <Puzzle class="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h4 class="font-medium">
                        {{ formatPluginName(plugin.name) }}
                      </h4>
                      <p class="text-sm text-muted-foreground">
                        v{{ plugin.version }}
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline">
                    {{ plugin.supportedFeatures.length }} features
                  </Badge>
                </div>
                <div class="mt-3 flex flex-wrap gap-1">
                  <Badge
                    v-for="feature in plugin.supportedFeatures.slice(0, 3)"
                    :key="feature"
                    variant="secondary"
                    class="text-xs"
                  >
                    {{ formatFeatureName(feature) }}
                  </Badge>
                  <Badge
                    v-if="plugin.supportedFeatures.length > 3"
                    variant="secondary"
                    class="text-xs"
                  >
                    +{{ plugin.supportedFeatures.length - 3 }} more
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <div v-if="selectedPlugin || isEditing" class="space-y-6">
          <Separator />

          <div class="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
            <div class="p-2 bg-primary/10 rounded-lg">
              <Puzzle class="h-6 w-6 text-primary" />
            </div>
            <div>
              <h4 class="font-medium">
                {{
                  formatPluginName(
                    selectedPlugin?.name || pluginConfig?.pluginName || "",
                  )
                }}
              </h4>
              <p class="text-sm text-muted-foreground">
                Configure calendar-specific plugin settings
              </p>
            </div>
          </div>

          <div class="space-y-4">
            <div class="flex items-center justify-between">
              <div>
                <Label class="text-base font-medium">Plugin Status</Label>
                <p class="text-sm text-muted-foreground">
                  Enable or disable this plugin for this calendar
                </p>
              </div>
              <Switch v-model="formData.enabled" />
            </div>

            <div class="flex items-center justify-between">
              <div>
                <Label class="text-base font-medium"
                  >Override Organization Settings</Label
                >
                <p class="text-sm text-muted-foreground">
                  Use calendar-specific credentials instead of organization
                  defaults
                </p>
              </div>
              <Switch v-model="showOrganizationOverride" />
            </div>
          </div>

          <div
            v-if="showOrganizationOverride && organizationSchema"
            class="space-y-4"
          >
            <Separator />
            <div>
              <Label class="text-base font-medium"
                >Organization Credentials</Label
              >
              <p class="text-sm text-muted-foreground mb-4">
                Calendar-specific credentials (overrides organization settings)
              </p>
            </div>

            <div
              v-for="group in organizationGroups"
              :key="group"
              class="space-y-4"
            >
              <h4 v-if="group !== 'default'" class="font-medium capitalize">
                {{ group.replace("-", " ") }}
              </h4>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div
                  v-for="field in getFieldsByGroup(
                    organizationSchema.fields,
                    group,
                  )"
                  :key="field.key"
                  class="space-y-2"
                >
                  <SchemaFormField
                    v-model="formData.credentials[field.key]"
                    :field="field"
                    :field-id="`org-${field.key}`"
                  />
                </div>
              </div>
            </div>
          </div>

          <div v-if="calendarSchema" class="space-y-4">
            <Separator />
            <div>
              <Label class="text-base font-medium">Calendar Settings</Label>
              <p class="text-sm text-muted-foreground mb-4">
                Configure calendar-specific plugin settings
              </p>
            </div>

            <div v-for="group in calendarGroups" :key="group" class="space-y-4">
              <h4 v-if="group !== 'default'" class="font-medium capitalize">
                {{ group.replace("-", " ") }}
              </h4>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div
                  v-for="field in getFieldsByGroup(
                    calendarSchema.fields,
                    group,
                  )"
                  :key="field.key"
                  class="space-y-2"
                >
                  <SchemaFormField
                    v-model="formData.settings[field.key]"
                    :field="field"
                    :field-id="`cal-${field.key}`"
                  />
                </div>
              </div>
            </div>
          </div>

          <div class="space-y-4">
            <Separator />
            <div>
              <Label class="text-base font-medium">Advanced Settings</Label>
              <p class="text-sm text-muted-foreground mb-4">
                Configure error handling and retry behavior
              </p>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="space-y-2">
                <Label for="max-retries">Max Retries</Label>
                <Input
                  id="max-retries"
                  v-model.number="formData.maxRetries"
                  type="number"
                  min="0"
                  max="10"
                  placeholder="3"
                />
                <p class="text-xs text-muted-foreground">
                  Maximum number of retry attempts on failure
                </p>
              </div>
            </div>
          </div>

          <div class="space-y-4">
            <Separator />
            <div class="flex items-center justify-between">
              <div>
                <Label class="text-base font-medium">Test Configuration</Label>
                <p class="text-sm text-muted-foreground">
                  Verify that your configuration works with the plugin setup
                </p>
              </div>
              <Button
                :disabled="isTestingConnection || !canTestConnection"
                variant="outline"
                @click="testConnection"
              >
                <TestTube class="h-4 w-4 mr-2" />
                {{ isTestingConnection ? "Testing..." : "Test Connection" }}
              </Button>
            </div>

            <div
              v-if="testResult"
              class="p-4 rounded-lg"
              :class="
                testResult.success
                  ? 'bg-green-50 border border-green-200 dark:bg-green-950/20 dark:border-green-800'
                  : 'bg-red-50 border border-red-200 dark:bg-red-950/20 dark:border-red-800'
              "
            >
              <div class="flex items-center gap-2">
                <CheckCircle
                  v-if="testResult.success"
                  class="h-5 w-5 text-green-600 dark:text-green-400"
                />
                <XCircle
                  v-else
                  class="h-5 w-5 text-red-600 dark:text-red-400"
                />
                <span
                  class="font-medium"
                  :class="
                    testResult.success
                      ? 'text-green-800 dark:text-green-200'
                      : 'text-red-800 dark:text-red-200'
                  "
                >
                  {{
                    testResult.success
                      ? "Configuration Test Successful"
                      : "Configuration Test Failed"
                  }}
                </span>
              </div>
              <p
                class="text-sm mt-1"
                :class="
                  testResult.success
                    ? 'text-green-700 dark:text-green-300'
                    : 'text-red-700 dark:text-red-300'
                "
              >
                {{ testResult.message }}
              </p>
            </div>
          </div>
        </div>
      </div>

      <DialogFooter>
        <Button variant="outline" @click="$emit('close')"> Cancel </Button>
        <Button :disabled="isSaving || !canSave" @click="saveConfiguration">
          {{ isSaving ? "Saving..." : isEditing ? "Update" : "Add Plugin" }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from "vue";
import { toast } from "vue-sonner";
import { Puzzle, TestTube, CheckCircle, XCircle } from "lucide-vue-next";

import SchemaFormField from "./SchemaFormField.vue";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import PluginService from "@/services/plugin.service";
import type {
  PluginInfo,
  CalendarPluginConfig,
  TestPluginConnectionResponse,
  PluginConfigurationSchema,
  PluginConfigField,
} from "@/types/plugin.types";

interface Props {
  open: boolean;
  calendarId: string;
  availablePlugins: PluginInfo[];
  pluginConfig?: CalendarPluginConfig | null;
}

const props = defineProps<Props>();
const emit = defineEmits<{
  close: [];
  success: [];
}>();

const selectedPlugin = ref<PluginInfo | null>(null);
const isEditing = computed(() => !!props.pluginConfig);

const formData = ref({
  enabled: true,
  credentials: {} as Record<string, any>,
  settings: {} as Record<string, any>,
  maxRetries: 3,
});

const showOrganizationOverride = ref(false);

const testResult = ref<TestPluginConnectionResponse | null>(null);
const isTestingConnection = ref(false);
const isSaving = ref(false);
const organizationSchema = ref<PluginConfigurationSchema | null>(null);
const calendarSchema = ref<PluginConfigurationSchema | null>(null);

const organizationGroups = computed(() => {
  if (!organizationSchema.value) return [];
  const groups = new Set(
    organizationSchema.value.fields.map((f) => f.group || "default"),
  );
  return Array.from(groups).sort((a, b) => {
    if (a === "credentials") return -1;
    if (b === "credentials") return 1;
    if (a === "default") return 1;
    if (b === "default") return -1;
    return a.localeCompare(b);
  });
});

const calendarGroups = computed(() => {
  if (!calendarSchema.value) return [];
  const groups = new Set(
    calendarSchema.value.fields
      .filter((f) => f.group !== "credential-override")
      .map((f) => f.group || "default"),
  );
  return Array.from(groups).sort((a, b) => {
    if (a === "default") return 1;
    if (b === "default") return -1;
    return a.localeCompare(b);
  });
});

const canTestConnection = computed(() => {
  return selectedPlugin.value !== null || isEditing.value;
});

const canSave = computed(() => {
  if (!selectedPlugin.value && !isEditing.value) return false;

  if (showOrganizationOverride.value && organizationSchema.value) {
    const hasCredentialValues = Object.values(formData.value.credentials).some(
      (val) => val !== undefined && val !== "",
    );
    if (hasCredentialValues) {
      const requiredOrgFields = organizationSchema.value.fields.filter(
        (f) => f.required,
      );
      for (const field of requiredOrgFields) {
        if (!formData.value.credentials[field.key]) {
          return false;
        }
      }
    }
  }

  if (calendarSchema.value) {
    const requiredCalFields = calendarSchema.value.fields.filter(
      (f) => f.required,
    );
    for (const field of requiredCalFields) {
      if (
        formData.value.settings[field.key] === undefined ||
        formData.value.settings[field.key] === ""
      ) {
        return false;
      }
    }
  }

  return true;
});

onMounted(async () => {
  if (isEditing.value && props.pluginConfig) {
    formData.value.enabled = props.pluginConfig.enabled;
    showOrganizationOverride.value =
      props.pluginConfig.credentials &&
      Object.keys(props.pluginConfig.credentials).length > 0;
    formData.value.credentials = { ...(props.pluginConfig.credentials || {}) };
    formData.value.settings = { ...props.pluginConfig.settings };

    formData.value.maxRetries = props.pluginConfig.maxRetries || 3;

    selectedPlugin.value =
      props.availablePlugins.find(
        (p) => p.name === props.pluginConfig?.pluginName,
      ) || null;

    if (selectedPlugin.value) {
      await loadPluginSchemas(selectedPlugin.value.name);
    }
  }
});

async function selectPlugin(plugin: PluginInfo) {
  selectedPlugin.value = plugin;
  testResult.value = null;

  formData.value = {
    enabled: true,
    credentials: {},
    settings: {},
    maxRetries: 3,
  };

  showOrganizationOverride.value = false;

  await loadPluginSchemas(plugin.name);
  setDefaultValues();
}

async function loadPluginSchemas(pluginName: string) {
  try {
    const schemaData = await PluginService.getCalendarPluginSchema(
      props.calendarId,
      pluginName,
    );
    organizationSchema.value = schemaData.organizationSchema;
    calendarSchema.value = schemaData.calendarSchema;
    console.log(`Loaded schemas for ${pluginName}:`, {
      organizationSchema: organizationSchema.value,
      calendarSchema: calendarSchema.value,
    });
  } catch (apiError) {
    console.warn(
      `Failed to load schemas from API for ${pluginName}:`,
      apiError,
    );

    if (
      selectedPlugin.value?.organizationSchema &&
      selectedPlugin.value?.calendarSchema
    ) {
      console.log(`Using embedded schemas for ${pluginName}`);
      organizationSchema.value = selectedPlugin.value.organizationSchema;
      calendarSchema.value = selectedPlugin.value.calendarSchema;
    } else {
      console.warn(`No embedded schemas available for ${pluginName}`);
      organizationSchema.value = null;
      calendarSchema.value = null;
    }
  }
}

function setDefaultValues() {
  if (organizationSchema.value) {
    organizationSchema.value.fields.forEach((field) => {
      if (
        field.defaultValue !== undefined &&
        !formData.value.credentials[field.key]
      ) {
        formData.value.credentials[field.key] = field.defaultValue;
      }
    });
  }

  if (calendarSchema.value) {
    calendarSchema.value.fields.forEach((field) => {
      if (
        field.defaultValue !== undefined &&
        !formData.value.settings[field.key]
      ) {
        formData.value.settings[field.key] = field.defaultValue;
      }
    });
  }
}

function getFieldsByGroup(
  fields: PluginConfigField[],
  group: string,
): PluginConfigField[] {
  return fields.filter((f) => (f.group || "default") === group);
}

async function testConnection() {
  if (!canTestConnection.value) return;

  try {
    isTestingConnection.value = true;
    testResult.value = null;

    const pluginName =
      selectedPlugin.value?.name || props.pluginConfig?.pluginName;
    if (!pluginName) return;

    testResult.value = await PluginService.testCalendarPluginConnection(
      props.calendarId,
      pluginName,
    );
  } catch (error: any) {
    testResult.value = {
      success: false,
      message: error.message,
      testedAt: new Date().toISOString(),
    };
  } finally {
    isTestingConnection.value = false;
  }
}

async function saveConfiguration() {
  if (!canSave.value) return;

  try {
    isSaving.value = true;

    const pluginName =
      selectedPlugin.value?.name || props.pluginConfig?.pluginName;
    if (!pluginName) return;

    const hasCredentialValues =
      showOrganizationOverride.value &&
      Object.values(formData.value.credentials).some(
        (val) => val !== undefined && val !== "",
      );

    const payload = {
      pluginName,
      credentials: hasCredentialValues ? formData.value.credentials : undefined,
      settings: formData.value.settings,
      enabled: formData.value.enabled,
      maxRetries: formData.value.maxRetries,
    };

    if (isEditing.value) {
      await PluginService.updateCalendarPluginConfig(
        props.calendarId,
        pluginName,
        {
          credentials: payload.credentials,
          settings: payload.settings,
          enabled: payload.enabled,
          maxRetries: payload.maxRetries,
        },
      );
      toast.success("Calendar plugin configuration updated successfully");
    } else {
      await PluginService.createCalendarPluginConfig(props.calendarId, payload);
      toast.success("Calendar plugin configuration created successfully");
    }

    emit("success");
  } catch (error: any) {
    toast.error(
      `Failed to ${isEditing.value ? "update" : "create"} calendar plugin configuration`,
      {
        description: error.message,
      },
    );
  } finally {
    isSaving.value = false;
  }
}

function formatPluginName(name: string): string {
  return name
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function formatFeatureName(feature: string): string {
  return feature
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

watch(
  () => props.open,
  (newOpen) => {
    if (!newOpen && !isEditing.value) {
      selectedPlugin.value = null;
      testResult.value = null;
      showOrganizationOverride.value = false;
    }
  },
);

watch(
  () => showOrganizationOverride.value,
  (newValue) => {
    if (!newValue) {
      formData.value.credentials = {};
    }
  },
);
</script>
