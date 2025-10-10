<template>
  <Dialog :open="open" @update:open="$emit('close')">
    <DialogContent class="max-h-[85vh] !max-w-5xl w-full overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Activate Plugin for Calendar</DialogTitle>
        <DialogDescription>
          Select and configure a plugin to activate for this calendar.
          Configuration inherits from base settings in organization
          installation.
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-6">
        <!-- Plugin Selection -->
        <div v-if="!selectedPlugin" class="space-y-4">
          <Label>Select Plugin</Label>
          <div class="grid grid-cols-1 gap-3">
            <Card
              v-for="plugin in availablePlugins"
              :key="plugin.id"
              :class="[
                'cursor-pointer transition-all',
                'hover:border-primary/50',
              ]"
              @click="selectPlugin(plugin)"
            >
              <CardContent class="p-4">
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-3">
                    <div
                      v-if="plugin.logoUrl"
                      class="flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-1.5"
                    >
                      <img
                        :src="apiBaseUrl + plugin.logoUrl"
                        :alt="plugin.name + ' logo'"
                        class="w-full h-full object-contain"
                      />
                    </div>
                    <Puzzle v-else class="h-5 w-5" />
                    <div>
                      <h4 class="font-medium">{{ plugin.name }}</h4>
                      <p class="text-sm text-muted-foreground">
                        v{{ plugin.version }} • {{ plugin.description }}
                      </p>
                    </div>
                  </div>
                  <div class="flex items-center gap-2">
                    <Badge
                      v-if="hasOrgActivation(plugin)"
                      variant="secondary"
                      class="text-xs"
                    >
                      <span
                        class="inline-block w-1.5 h-1.5 rounded-full bg-blue-500 mr-1"
                      ></span>
                      Org Config
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <!-- Loading Schema -->
        <div v-if="selectedPlugin && isLoadingSchema" class="space-y-4">
          <Skeleton class="h-8 w-full" />
          <Skeleton class="h-64 w-full" />
        </div>

        <!-- Configuration Form -->
        <div
          v-if="selectedPlugin && pluginSchema && !isLoadingSchema"
          class="space-y-6"
        >
          <div class="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
            <div
              v-if="selectedPlugin.logoUrl"
              class="flex-shrink-0 w-12 h-12 rounded-lg flex items-center justify-center bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-2"
            >
              <img
                :src="apiBaseUrl + selectedPlugin.logoUrl"
                :alt="selectedPlugin.name + ' logo'"
                class="w-full h-full object-contain"
              />
            </div>
            <Puzzle v-else class="h-6 w-6" />
            <div class="flex-1">
              <h4 class="font-medium">{{ selectedPlugin.name }}</h4>
              <p class="text-sm text-muted-foreground">
                Configure calendar-specific plugin settings
              </p>
            </div>
            <Button variant="ghost" size="sm" @click="resetSelection">
              Change
            </Button>
          </div>

          <div
            v-if="
              organizationResolvedConfig &&
              hasOrganizationConfig &&
              sharedFields.length > 0
            "
            class="space-y-4"
          >
            <div class="flex items-center justify-between">
              <div>
                <h3 class="text-lg font-semibold flex items-center gap-2">
                  <Layers class="h-5 w-5 text-blue-600" />
                  Base Configuration
                </h3>
                <p class="text-sm text-muted-foreground mt-1">
                  Settings inherited from organization level installation of the
                  plugin
                </p>
              </div>
              <Badge variant="secondary" class="text-xs">
                <span
                  class="inline-block w-1.5 h-1.5 rounded-full bg-blue-500 mr-1"
                ></span>
                From Organization
              </Badge>
            </div>

            <div
              class="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-blue-50/50 dark:bg-blue-950/20 rounded-lg border border-blue-200/50"
            >
              <SchemaFormField
                v-for="field in sharedFields"
                :key="field.key"
                :model-value="
                  organizationResolvedConfig.config[field.key] ??
                  field.defaultValue
                "
                :field="field"
                :field-id="`inherited-shared-${field.key}`"
                :readonly="true"
              />
            </div>
          </div>

          <div v-if="calendarScopeFields.length > 0" class="space-y-4">
            <div>
              <h3 class="text-lg font-semibold flex items-center gap-2">
                <Settings class="h-5 w-5" />
                Calendar Scope Settings
              </h3>
              <p class="text-sm text-muted-foreground mt-1">
                Provide calendar specific configuration
              </p>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <SchemaFormField
                v-for="field in calendarScopeFields"
                :key="field.key"
                v-model="calendarScopeConfigValues[field.key]"
                :field="field"
                :field-id="`calendar-scope-${field.key}`"
                :inherited-value="
                  organizationResolvedConfig?.config?.[field.key]
                "
                @validation-error="
                  (err) =>
                    handleValidationError('calendarScope', field.key, err)
                "
              />
            </div>
          </div>

          <!-- No Configuration Message -->
          <Alert
            v-if="
              sharedFields.length === 0 &&
              calendarScopeFields.length === 0 &&
              !hasOrganizationConfig
            "
          >
            <Info class="h-4 w-4" />
            <AlertTitle>No Configuration Required</AlertTitle>
            <AlertDescription>
              This plugin does not require any configuration to activate at the
              calendar level.
            </AlertDescription>
          </Alert>

          <!-- Shared Config Warning for Calendar -->
          <Alert
            v-if="sharedFields.length > 0 && !organizationResolvedConfig"
            variant="destructive"
          >
            <AlertCircle class="h-4 w-4" />
            <AlertTitle>Organization Activation Required</AlertTitle>
            <AlertDescription>
              This plugin must first be activated at the organization level
              before it can be activated for individual calendars. Please
              contact your administrator.
            </AlertDescription>
          </Alert>
        </div>

        <!-- Error Loading Schema -->
        <Alert v-if="selectedPlugin && schemaError" variant="destructive">
          <AlertCircle class="h-4 w-4" />
          <AlertTitle>Error Loading Configuration</AlertTitle>
          <AlertDescription>
            {{ schemaError }}
          </AlertDescription>
        </Alert>
      </div>

      <DialogFooter>
        <Button variant="outline" @click="$emit('close')"> Cancel </Button>
        <Button
          v-if="selectedPlugin"
          :disabled="
            isSubmitting ||
            hasValidationErrors ||
            isLoadingSchema ||
            (!organizationResolvedConfig && sharedFields.length > 0)
          "
          @click="handleActivate"
        >
          <Loader2 v-if="isSubmitting" class="h-4 w-4 mr-2 animate-spin" />
          Activate for Calendar
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch, reactive } from "vue";
import { toast } from "vue-sonner";
import {
  Puzzle,
  Info,
  Loader2,
  Settings,
  Layers,
  AlertCircle,
} from "lucide-vue-next";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import SchemaFormField from "@/components/modules/plugins/SchemaFormField.vue";
import PluginService from "@/services/plugin.service";
import type {
  PluginDto,
  PluginConfigurationSchema,
  PluginConfigSchema,
  PluginFormField,
  ResolvedConfig,
} from "@/services/plugin.service";
import { getApiBaseUrl } from "@/services/client";

interface Props {
  open: boolean;
  availablePlugins: PluginDto[];
  orgId: string;
  calendarId: string;
}

const props = defineProps<Props>();
const emit = defineEmits<{
  close: [];
  success: [];
}>();

const apiBaseUrl = getApiBaseUrl();
const selectedPlugin = ref<PluginDto | null>(null);
const pluginSchema = ref<PluginConfigurationSchema | null>(null);

/**
 * Resolved configuration inherited from organization level.
 * Corresponds to ResolvedConfig from API endpoint:
 * GET /organizations/:orgId/plugins/:pluginId/config/resolved
 */
const organizationResolvedConfig = ref<ResolvedConfig | null>(null);
const isLoadingSchema = ref(false);
const schemaError = ref<string | null>(null);
const isSubmitting = ref(false);

// Form values (only calendar scope config for calendar level)
const calendarScopeConfigValues = reactive<Record<string, any>>({});

// Validation errors
const validationErrors = reactive<
  Record<string, Record<string, string | null>>
>({
  calendarScope: {},
});

const hasValidationErrors = computed(() => {
  return Object.values(validationErrors.calendarScope).some(
    (err) => err !== null,
  );
});

const hasOrganizationConfig = computed(() => {
  return (
    organizationResolvedConfig.value &&
    organizationResolvedConfig.value.config &&
    Object.keys(organizationResolvedConfig.value.config).length > 0
  );
});

/**
 * Form fields derived from the 'shared' schema section.
 * These are base configuration values inherited by all scopes.
 */
const sharedFields = computed((): PluginFormField[] => {
  if (!pluginSchema.value?.shared) return [];
  return convertSchemaToFields(pluginSchema.value.shared.schema);
});

/**
 * Form fields derived from the 'scopes.calendar' schema section.
 * These are calendar-specific configuration overrides.
 */
const calendarScopeFields = computed((): PluginFormField[] => {
  if (!pluginSchema.value?.scopes?.calendar) return [];
  const calSchema = pluginSchema.value.scopes.calendar;
  return convertSchemaToFields(calSchema);
});

// Helper functions
function convertSchemaToFields(schema: PluginConfigSchema): PluginFormField[] {
  const fields: PluginFormField[] = [];
  for (const [key, fieldSchema] of Object.entries(schema)) {
    fields.push({
      key,
      label: generateLabel(key),
      type: mapSchemaTypeToFormType(fieldSchema),
      description: fieldSchema.description,
      required: fieldSchema.required || false,
      defaultValue: fieldSchema.default,
      sensitive: fieldSchema.sensitive || false,
      validation: extractValidation(fieldSchema),
    });
  }
  return fields;
}

function mapSchemaTypeToFormType(schema: any): PluginFormField["type"] {
  if (schema.enum && schema.enum.length > 0) {
    return schema.type === "array" ? "multiselect" : "select";
  }
  if (schema.sensitive && schema.type === "string") return "password";
  if (schema.type === "string" && schema.pattern) {
    if (
      schema.pattern.includes("@") ||
      schema.description?.toLowerCase().includes("email")
    )
      return "email";
    if (
      schema.pattern.includes("http") ||
      schema.description?.toLowerCase().includes("url")
    )
      return "url";
  }
  switch (schema.type) {
    case "string":
      return "text";
    case "number":
      return "number";
    case "boolean":
      return "boolean";
    case "array":
      return "multiselect";
    default:
      return "text";
  }
}

function extractValidation(schema: any): PluginFormField["validation"] {
  const validation: PluginFormField["validation"] = {};
  if (schema.minimum !== undefined) validation.min = schema.minimum;
  if (schema.maximum !== undefined) validation.max = schema.maximum;
  if (schema.pattern) validation.pattern = schema.pattern;
  if (schema.enum && schema.enum.length > 0) {
    validation.options = schema.enum.map((value: any) => ({
      value,
      label: typeof value === "string" ? generateLabel(value) : String(value),
    }));
  }
  return Object.keys(validation).length > 0 ? validation : undefined;
}

function generateLabel(key: string): string {
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/[_-]/g, " ")
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ")
    .trim();
}

function convertFormToConfig(
  fields: PluginFormField[],
  values: Record<string, any>,
): Record<string, any> {
  const config: Record<string, any> = {};
  for (const field of fields) {
    const value = values[field.key];
    if ((value === undefined || value === null) && !field.required) continue;
    config[field.key] = value;
  }
  return config;
}

function hasOrgActivation(plugin: PluginDto): boolean {
  return plugin.activations.some((a) => a.scope === "organization");
}

async function selectPlugin(plugin: PluginDto) {
  selectedPlugin.value = plugin;
  await loadPluginSchema(plugin.id);
}

async function loadPluginSchema(pluginId: string) {
  try {
    isLoadingSchema.value = true;
    schemaError.value = null;

    // Load schema
    pluginSchema.value = await PluginService.getPluginSchema(pluginId);

    // Load organization resolved config (for inheritance display)
    try {
      organizationResolvedConfig.value =
        await PluginService.getResolvedConfigForOrganization(
          props.orgId,
          pluginId,
        );
    } catch {
      // Organization config may not exist, which is fine
      organizationResolvedConfig.value = null;
    }

    // Initialize form values with defaults
    calendarScopeFields.value.forEach((field) => {
      if (field.defaultValue !== undefined) {
        calendarScopeConfigValues[field.key] = field.defaultValue;
      }
    });
  } catch (error: any) {
    schemaError.value =
      error.message || "Failed to load plugin configuration schema";
  } finally {
    isLoadingSchema.value = false;
  }
}

function handleValidationError(
  section: "calendarScope",
  fieldKey: string,
  error: string | null,
) {
  validationErrors[section][fieldKey] = error;
}

async function handleActivate() {
  if (!selectedPlugin.value || !pluginSchema.value) return;

  try {
    isSubmitting.value = true;

    // Convert form values to config object (localConfig for calendar scope)
    const localConfig = convertFormToConfig(
      calendarScopeFields.value,
      calendarScopeConfigValues,
    );

    await PluginService.activatePluginForCalendar(
      props.orgId,
      props.calendarId,
      selectedPlugin.value.id,
      {
        localConfig,
      },
    );

    toast.success("Plugin activated successfully", {
      description: `${selectedPlugin.value.name} has been activated for this calendar`,
    });

    emit("success");
  } catch (error: any) {
    toast.error("Failed to activate plugin", {
      description: error.message || "An error occurred",
    });
  } finally {
    isSubmitting.value = false;
  }
}

function resetSelection() {
  selectedPlugin.value = null;
  pluginSchema.value = null;
  organizationResolvedConfig.value = null;
  schemaError.value = null;
  Object.keys(calendarScopeConfigValues).forEach(
    (key) => delete calendarScopeConfigValues[key],
  );
  validationErrors.calendarScope = {};
}

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) {
      resetSelection();
    }
  },
);

watch(
  () => props.availablePlugins,
  (plugins) => {
    if (plugins.length === 1 && !selectedPlugin.value && props.open) {
      selectPlugin(plugins[0]);
    }
  },
  { immediate: true },
);
</script>
