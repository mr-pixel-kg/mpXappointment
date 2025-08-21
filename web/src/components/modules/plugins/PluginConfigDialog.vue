<template>
  <Dialog :open="open" @update:open="$emit('close')">
    <DialogContent class="max-h-[80vh] !max-w-5xl w-full overflow-y-auto">
      <DialogHeader>
        <DialogTitle>
          {{ isEditing ? "Edit Plugin Configuration" : "Configure Plugin" }}
        </DialogTitle>
        <DialogDescription>
          {{
            isEditing
              ? `Update configuration for ${formatPluginName(selectedPlugin?.name || pluginConfig?.pluginName || "")}`
              : "Select a plugin and configure its settings"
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
                'cursor-pointer transition-all',
                selectedPlugin?.name === plugin.name
                  ? 'ring-2 ring-primary border-primary'
                  : 'hover:border-primary/50',
              ]"
              @click="selectPlugin(plugin)"
            >
              <CardContent class="p-4">
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-3">
                    <Puzzle class="h-5 w-5" />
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
            <Puzzle class="h-6 w-6" />
            <div>
              <h4 class="font-medium">
                {{
                  formatPluginName(
                    selectedPlugin?.name || pluginConfig?.pluginName || "",
                  )
                }}
              </h4>
              <p class="text-sm text-muted-foreground">
                Configure connection credentials and settings
              </p>
            </div>
          </div>

          <div class="space-y-4">
            <div class="flex items-center justify-between">
              <Label>Plugin Enabled</Label>
              <Switch v-model="formData.enabled" />
            </div>
          </div>

          <div v-if="organizationSchema" class="space-y-4">
            <div>
              <Label class="text-base font-medium">Plugin Configuration</Label>
              <p class="text-sm text-muted-foreground mb-4">
                Configure the plugin settings and credentials for your
                organization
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
                    v-if="group === 'credentials' || group === 'settings'"
                    v-model="formData[group][field.key]"
                    :field="field"
                    :field-id="`org-${field.key}`"
                  />
                  <SchemaFormField
                    v-else
                    v-model="formData.settings[field.key]"
                    :field="field"
                    :field-id="`org-${field.key}`"
                  />
                </div>
              </div>
            </div>
          </div>

          <div v-else class="space-y-4">
            <div>
              <Label class="text-base font-medium">Configuration (JSON)</Label>
              <p class="text-sm text-muted-foreground mb-4">
                Configure the plugin using JSON format
              </p>
            </div>
            <div class="space-y-4">
              <div class="space-y-2">
                <Label>Credentials (JSON format)</Label>
                <Textarea
                  v-model="credentialsJson"
                  placeholder='{"key": "value", "another": "setting"}'
                  rows="4"
                />
              </div>
              <div class="space-y-2">
                <Label>Settings (JSON format)</Label>
                <Textarea
                  v-model="settingsJson"
                  placeholder='{"timeout": 30000, "retries": 3}'
                  rows="4"
                />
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
                <Label for="org-max-retries">Max Retries</Label>
                <Input
                  id="org-max-retries"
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
                <Label class="text-base font-medium">Test Connection</Label>
                <p class="text-sm text-muted-foreground">
                  Verify that your configuration works correctly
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
                  ? 'bg-green-50 border border-green-200'
                  : 'bg-red-50 border border-red-200'
              "
            >
              <div class="flex items-center gap-2">
                <CheckCircle
                  v-if="testResult.success"
                  class="h-5 w-5 text-green-600"
                />
                <XCircle v-else class="h-5 w-5 text-red-600" />
                <span
                  class="font-medium"
                  :class="
                    testResult.success ? 'text-green-800' : 'text-red-800'
                  "
                >
                  {{
                    testResult.success
                      ? "Connection Successful"
                      : "Connection Failed"
                  }}
                </span>
              </div>
              <p
                class="text-sm mt-1"
                :class="testResult.success ? 'text-green-700' : 'text-red-700'"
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
          {{ isSaving ? "Saving..." : isEditing ? "Update" : "Create" }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from "vue";
import { useRoute } from "vue-router";
import { toast } from "vue-sonner";
import { Puzzle, TestTube, CheckCircle, XCircle } from "lucide-vue-next";

import SchemaFormField from "./SchemaFormField.vue";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  PluginConfig,
  TestPluginConnectionResponse,
  PluginConfigurationSchema,
  PluginConfigField,
} from "@/types/plugin.types";

interface Props {
  open: boolean;
  availablePlugins: PluginInfo[];
  pluginConfig?: PluginConfig | null;
}

const props = defineProps<Props>();
const emit = defineEmits<{
  close: [];
  success: [];
}>();

const route = useRoute();
const orgId = computed(() => route.params.orgId as string);

const selectedPlugin = ref<PluginInfo | null>(null);
const isEditing = computed(() => !!props.pluginConfig);

const formData = ref({
  enabled: true,
  credentials: {} as Record<string, any>,
  settings: {} as Record<string, any>,
  maxRetries: 3,
});

const credentialsJson = ref("");
const settingsJson = ref("");
const testResult = ref<TestPluginConnectionResponse | null>(null);
const isTestingConnection = ref(false);
const isSaving = ref(false);
const organizationSchema = ref<PluginConfigurationSchema | null>(null);

const organizationGroups = computed(() => {
  if (!organizationSchema.value) return [];
  const groups = new Set(
    organizationSchema.value.fields.map((f) => f.group || "default"),
  );
  return Array.from(groups).sort((a, b) => {
    if (a === "credentials") return -1;
    if (b === "credentials") return 1;
    if (a === "settings") return -1;
    if (b === "settings") return 1;
    if (a === "default") return 1;
    if (b === "default") return -1;
    return a.localeCompare(b);
  });
});

function getFieldsByGroup(
  fields: PluginConfigField[],
  group: string,
): PluginConfigField[] {
  return fields.filter((f) => (f.group || "default") === group);
}

const canTestConnection = computed(() => {
  if (organizationSchema.value) {
    const requiredFields = organizationSchema.value.fields.filter(
      (f) => f.required,
    );
    for (const field of requiredFields) {
      const group = field.group || "settings";
      const value =
        group === "credentials"
          ? formData.value.credentials[field.key]
          : formData.value.settings[field.key];
      if (!value) return false;
    }
    return true;
  }
  return !!credentialsJson.value.trim();
});

const canSave = computed(() => {
  if (!selectedPlugin.value && !isEditing.value) return false;
  if (organizationSchema.value) {
    return canTestConnection.value;
  }
  return !!credentialsJson.value.trim();
});

onMounted(async () => {
  if (isEditing.value && props.pluginConfig) {
    formData.value.enabled = props.pluginConfig.enabled;
    formData.value.credentials = { ...props.pluginConfig.credentials };
    formData.value.settings = { ...props.pluginConfig.settings };
    formData.value.maxRetries = props.pluginConfig.maxRetries || 3;

    selectedPlugin.value =
      props.availablePlugins.find(
        (p) => p.name === props.pluginConfig?.pluginName,
      ) || null;

    if (selectedPlugin.value) {
      await loadPluginSchema(selectedPlugin.value.name);
    }

    if (!organizationSchema.value) {
      credentialsJson.value = JSON.stringify(
        formData.value.credentials,
        null,
        2,
      );
      settingsJson.value = JSON.stringify(formData.value.settings, null, 2);
    }
  }
});

watch([credentialsJson, settingsJson], () => {
  if (!organizationSchema.value) {
    try {
      formData.value.credentials = credentialsJson.value.trim()
        ? JSON.parse(credentialsJson.value)
        : {};
    } catch (e) {
      console.warn("Invalid json in credentialsJson:", e);
    }

    try {
      formData.value.settings = settingsJson.value.trim()
        ? JSON.parse(settingsJson.value)
        : {};
    } catch (e) {
      console.warn("Invalid json in settingsJson:", e);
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

  await loadPluginSchema(plugin.name);
  setDefaultValues();
}

async function testConnection() {
  if (!canTestConnection.value) return;

  try {
    isTestingConnection.value = true;
    testResult.value = null;

    const pluginName =
      selectedPlugin.value?.name || props.pluginConfig?.pluginName;
    if (!pluginName) return;

    const payload = {
      credentials: formData.value.credentials,
      settings: formData.value.settings,
    };

    testResult.value = await PluginService.testPluginConnection(
      orgId.value,
      pluginName,
      payload,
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

async function loadPluginSchema(pluginName: string) {
  try {
    organizationSchema.value =
      await PluginService.getOrganizationConfigurationSchema(
        orgId.value,
        pluginName,
      );
    console.log(`Loaded schema for ${pluginName}:`, organizationSchema.value);
  } catch (apiError) {
    console.warn(`Failed to load schema from API for ${pluginName}:`, apiError);

    if (selectedPlugin.value?.organizationSchema) {
      console.log(`Using embedded schema for ${pluginName}`);
      organizationSchema.value = selectedPlugin.value.organizationSchema;
    } else {
      console.warn(
        `No embedded schema available for ${pluginName}, falling back to JSON mode`,
      );
      organizationSchema.value = null;
    }
  }
}

function setDefaultValues() {
  if (organizationSchema.value) {
    organizationSchema.value.fields.forEach((field) => {
      if (field.defaultValue !== undefined) {
        const group = field.group || "settings";
        const target =
          group === "credentials"
            ? formData.value.credentials
            : formData.value.settings;
        if (!target[field.key]) {
          target[field.key] = field.defaultValue;
        }
      }
    });
  }
}

async function saveConfiguration() {
  if (!canSave.value) return;

  try {
    isSaving.value = true;

    const pluginName =
      selectedPlugin.value?.name || props.pluginConfig?.pluginName;
    if (!pluginName) return;

    const payload = {
      pluginName,
      credentials: formData.value.credentials,
      settings: formData.value.settings,
      enabled: formData.value.enabled,
      maxRetries: formData.value.maxRetries,
    };

    if (isEditing.value) {
      await PluginService.updatePluginConfig(orgId.value, pluginName, {
        credentials: payload.credentials,
        settings: payload.settings,
        enabled: payload.enabled,
      });
      toast.success("Plugin configuration updated successfully");
    } else {
      await PluginService.createPluginConfig(orgId.value, payload);
      toast.success("Plugin configuration created successfully");
    }

    emit("success");
  } catch (error: any) {
    toast.error(
      `Failed to ${isEditing.value ? "update" : "create"} plugin configuration`,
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
</script>
