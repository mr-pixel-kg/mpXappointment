<template>
  <Dialog :open="open" @update:open="$emit('close')">
    <DialogContent class="max-h-[85vh] !max-w-4xl w-full overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Edit {{ plugin.name }} Configuration</DialogTitle>
        <DialogDescription>
          Update the configuration for this plugin
        </DialogDescription>
      </DialogHeader>

      <div v-if="isLoadingSchema" class="space-y-4">
        <Skeleton class="h-8 w-full" />
        <Skeleton class="h-64 w-full" />
      </div>

      <div v-else-if="schemaError" class="space-y-4">
        <Alert variant="destructive">
          <AlertCircle class="h-4 w-4" />
          <AlertTitle>Error Loading Configuration</AlertTitle>
          <AlertDescription>{{ schemaError }}</AlertDescription>
        </Alert>
      </div>

      <div v-else-if="pluginSchema" class="space-y-6">
        <!-- Plugin Header -->
        <div class="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
          <Settings class="h-6 w-6" />
          <div class="flex-1">
            <h4 class="font-medium">{{ plugin.name }}</h4>
            <p class="text-sm text-muted-foreground">
              {{
                calendarId
                  ? "Configure calendar-specific plugin settings"
                  : "Configure organization-level plugin settings"
              }}
            </p>
          </div>
        </div>

        <div
          v-if="
            calendarId &&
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
                Settings inherited from organization level (read-only)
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

        <!-- Shared Configuration Section (Organization Level Only) -->
        <div v-if="!calendarId && sharedFields.length > 0" class="space-y-4">
          <div>
            <h3 class="text-lg font-semibold flex items-center gap-2">
              <Settings class="h-5 w-5" />
              Base Configuration
            </h3>
            <p class="text-sm text-muted-foreground mt-1">
              Shared settings that will be inherited by all calendars in your
              organization
            </p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <SchemaFormField
              v-for="field in sharedFields"
              :key="field.key"
              v-model="sharedConfigValues[field.key]"
              :field="field"
              :field-id="`shared-${field.key}`"
              @validation-error="
                (err) => handleValidationError('shared', field.key, err)
              "
            />
          </div>
        </div>

        <!-- Scope Configuration Section -->
        <div v-if="scopeFields.length > 0" class="space-y-4">
          <div>
            <h3 class="text-lg font-semibold flex items-center gap-2">
              <Layers v-if="!calendarId" class="h-5 w-5" />
              <Settings v-else class="h-5 w-5" />
              {{
                calendarId
                  ? "Calendar Scope Settings"
                  : "Organization Scope Settings"
              }}
            </h3>
            <p class="text-sm text-muted-foreground mt-1">
              {{
                calendarId
                  ? "Override organization settings or provide calendar-specific configuration"
                  : "Organization-specific configuration values"
              }}
            </p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <SchemaFormField
              v-for="field in scopeFields"
              :key="field.key"
              v-model="scopeConfigValues[field.key]"
              :field="field"
              :field-id="`scope-${field.key}`"
              :inherited-value="
                calendarId
                  ? organizationResolvedConfig?.config?.[field.key]
                  : undefined
              "
              @validation-error="
                (err) => handleValidationError('scope', field.key, err)
              "
            />
          </div>
        </div>

        <!-- No Configuration Message -->
        <Alert v-if="sharedFields.length === 0 && scopeFields.length === 0">
          <Info class="h-4 w-4" />
          <AlertTitle>No Configuration Available</AlertTitle>
          <AlertDescription>
            This plugin does not have any configurable settings.
          </AlertDescription>
        </Alert>
      </div>

      <DialogFooter>
        <Button variant="outline" @click="$emit('close')"> Cancel </Button>
        <Button
          v-if="pluginSchema"
          :disabled="isSubmitting || hasValidationErrors || isLoadingSchema"
          @click="handleSave"
        >
          <Loader2 v-if="isSubmitting" class="h-4 w-4 mr-2 animate-spin" />
          Save Changes
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch, reactive, onMounted } from "vue";
import { toast } from "vue-sonner";
import { Info, Loader2, Settings, Layers, AlertCircle } from "lucide-vue-next";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import SchemaFormField from "@/components/modules/plugins/SchemaFormField.vue";
import PluginService from "@/services/plugin.service";
import type {
  PluginDto,
  PluginConfigurationSchema,
  PluginConfigSchema,
  ResolvedConfig,
} from "@/services/plugin.service";

interface Props {
  open: boolean;
  plugin: PluginDto;
  orgId: string;
  calendarId?: string;
}

interface PluginFormField {
  key: string;
  label: string;
  type:
    | "text"
    | "password"
    | "email"
    | "url"
    | "number"
    | "boolean"
    | "select"
    | "multiselect";
  description?: string;
  required: boolean;
  defaultValue?: any;
  placeholder?: string;
  sensitive?: boolean;
  validation?: {
    min?: number;
    max?: number;
    pattern?: string;
    options?: Array<{ value: any; label: string }>;
  };
}

const props = defineProps<Props>();
const emit = defineEmits<{
  close: [];
  success: [];
}>();

const pluginSchema = ref<PluginConfigurationSchema | null>(null);
const currentResolvedConfig = ref<ResolvedConfig | null>(null);

/**
 * Resolved configuration inherited from organization level (calendar scope only).
 * Corresponds to ResolvedConfig from API endpoint:
 * GET /organizations/:orgId/plugins/:pluginId/config/resolved
 */
const organizationResolvedConfig = ref<ResolvedConfig | null>(null);
const isLoadingSchema = ref(false);
const schemaError = ref<string | null>(null);
const isSubmitting = ref(false);

/**
 * Form values for shared configuration (inherited by all scopes).
 * Maps to API DTO property: baseConfig
 */
const sharedConfigValues = reactive<Record<string, any>>({});

/**
 * Form values for scope-specific configuration (organization or calendar).
 * Maps to API DTO property: localConfig
 */
const scopeConfigValues = reactive<Record<string, any>>({});

// Validation errors
const validationErrors = reactive<
  Record<string, Record<string, string | null>>
>({
  shared: {},
  scope: {},
});

const hasValidationErrors = computed(() => {
  return (
    Object.values(validationErrors.shared).some((err) => err !== null) ||
    Object.values(validationErrors.scope).some((err) => err !== null)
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
 * Form fields derived from the appropriate 'scopes' schema section.
 * Returns organization or calendar scope fields based on context.
 */
const scopeFields = computed((): PluginFormField[] => {
  if (!pluginSchema.value?.scopes) return [];

  const targetScope = props.calendarId ? "calendar" : "organization";
  const scopeSchema = pluginSchema.value.scopes[targetScope];

  if (!scopeSchema) return [];

  return convertSchemaToFields(scopeSchema);
});

// Helper: Convert backend schema to form fields
function convertSchemaToFields(schema: PluginConfigSchema): PluginFormField[] {
  const fields: PluginFormField[] = [];

  for (const [key, fieldSchema] of Object.entries(schema)) {
    const field: PluginFormField = {
      key,
      label: generateLabel(key),
      type: mapSchemaTypeToFormType(fieldSchema),
      description: fieldSchema.description,
      required: fieldSchema.required || false,
      defaultValue: fieldSchema.default,
      sensitive: fieldSchema.sensitive || false,
      validation: extractValidation(fieldSchema),
    };

    fields.push(field);
  }

  return fields;
}

// Helper: Map schema type to form type
function mapSchemaTypeToFormType(schema: any): PluginFormField["type"] {
  if (schema.enum && schema.enum.length > 0) {
    return schema.type === "array" ? "multiselect" : "select";
  }

  if (schema.sensitive && schema.type === "string") {
    return "password";
  }

  if (schema.type === "string" && schema.pattern) {
    if (
      schema.pattern.includes("@") ||
      schema.description?.toLowerCase().includes("email")
    ) {
      return "email";
    }
    if (
      schema.pattern.includes("http") ||
      schema.description?.toLowerCase().includes("url")
    ) {
      return "url";
    }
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

// Helper: Extract validation rules
function extractValidation(schema: any): PluginFormField["validation"] {
  const validation: PluginFormField["validation"] = {};

  if (schema.minimum !== undefined) {
    validation.min = schema.minimum;
  }

  if (schema.maximum !== undefined) {
    validation.max = schema.maximum;
  }

  if (schema.pattern) {
    validation.pattern = schema.pattern;
  }

  if (schema.enum && schema.enum.length > 0) {
    validation.options = schema.enum.map((value: any) => ({
      value,
      label: typeof value === "string" ? generateLabel(value) : String(value),
    }));
  }

  return Object.keys(validation).length > 0 ? validation : undefined;
}

// Helper: Generate label from key
function generateLabel(key: string): string {
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/[_-]/g, " ")
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ")
    .trim();
}

// Helper: Convert form values to config object
function convertFormToConfig(
  fields: PluginFormField[],
  values: Record<string, any>,
): Record<string, any> {
  const config: Record<string, any> = {};

  for (const field of fields) {
    const value = values[field.key];

    if ((value === undefined || value === null) && !field.required) {
      continue;
    }

    config[field.key] = value;
  }

  return config;
}

onMounted(async () => {
  await loadSchemaAndConfig();
});

async function loadSchemaAndConfig() {
  try {
    isLoadingSchema.value = true;
    schemaError.value = null;

    // Load schema from unified endpoint
    pluginSchema.value = await PluginService.getPluginSchema(props.plugin.id);

    // Load current resolved config
    if (props.calendarId) {
      currentResolvedConfig.value =
        await PluginService.getResolvedConfigForCalendar(
          props.orgId,
          props.calendarId,
          props.plugin.id,
        );

      // Get organization resolved config (for inheritance display)
      organizationResolvedConfig.value =
        await PluginService.getResolvedConfigForOrganization(
          props.orgId,
          props.plugin.id,
        );
    } else {
      currentResolvedConfig.value =
        await PluginService.getResolvedConfigForOrganization(
          props.orgId,
          props.plugin.id,
        );
    }

    // Populate form with current config values
    if (currentResolvedConfig.value?.config) {
      const config = currentResolvedConfig.value.config;
      const sources = currentResolvedConfig.value.sources;

      // For organization level: populate shared and scope configs based on sources
      if (!props.calendarId) {
        Object.entries(config).forEach(([key, value]) => {
          const source = sources[key];

          // shared.override means shared config that was overridden - still goes in shared fields
          if (source === "shared" || source === "shared.override") {
            sharedConfigValues[key] = value;
          } else if (source === "organization") {
            scopeConfigValues[key] = value;
          }
        });
      } else {
        // For calendar level: only populate scope config (calendar-specific)
        Object.entries(config).forEach(([key, value]) => {
          const source = sources[key];

          if (source === "calendar") {
            scopeConfigValues[key] = value;
          }
        });
      }
    }

    // Fill in defaults for any fields not in current config
    sharedFields.value.forEach((field) => {
      if (
        sharedConfigValues[field.key] === undefined &&
        field.defaultValue !== undefined
      ) {
        sharedConfigValues[field.key] = field.defaultValue;
      }
    });

    scopeFields.value.forEach((field) => {
      if (
        scopeConfigValues[field.key] === undefined &&
        field.defaultValue !== undefined
      ) {
        scopeConfigValues[field.key] = field.defaultValue;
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
  section: "shared" | "scope",
  fieldKey: string,
  error: string | null,
) {
  validationErrors[section][fieldKey] = error;
}

async function handleSave() {
  if (!pluginSchema.value) return;

  try {
    isSubmitting.value = true;

    // Update configuration
    if (props.calendarId) {
      // Calendar level: only update localConfig (calendar scope)
      const localConfig = convertFormToConfig(
        scopeFields.value,
        scopeConfigValues,
      );

      const payload: {
        baseConfig?: Record<string, any>;
        localConfig?: Record<string, any>;
      } = {};

      if (Object.keys(localConfig).length > 0) {
        payload.localConfig = localConfig;
      }

      await PluginService.updateConfigForCalendar(
        props.orgId,
        props.calendarId,
        props.plugin.id,
        payload,
      );
    } else {
      // Organization level: update both baseConfig (shared) and localConfig (org scope)
      const baseConfig = convertFormToConfig(
        sharedFields.value,
        sharedConfigValues,
      );
      const localConfig = convertFormToConfig(
        scopeFields.value,
        scopeConfigValues,
      );

      const payload: {
        baseConfig?: Record<string, any>;
        localConfig?: Record<string, any>;
      } = {};

      if (Object.keys(baseConfig).length > 0) {
        payload.baseConfig = baseConfig;
      }

      if (Object.keys(localConfig).length > 0) {
        payload.localConfig = localConfig;
      }

      await PluginService.updateConfigForOrganization(
        props.orgId,
        props.plugin.id,
        payload,
      );
    }

    toast.success("Configuration updated successfully", {
      description: `${props.plugin.name} configuration has been saved`,
    });

    emit("success");
  } catch (error: any) {
    toast.error("Failed to update configuration", {
      description: error.message || "An error occurred",
    });
  } finally {
    isSubmitting.value = false;
  }
}

// Reset form when dialog closes
watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) {
      pluginSchema.value = null;
      currentResolvedConfig.value = null;
      organizationResolvedConfig.value = null;
      schemaError.value = null;
      Object.keys(sharedConfigValues).forEach(
        (key) => delete sharedConfigValues[key],
      );
      Object.keys(scopeConfigValues).forEach(
        (key) => delete scopeConfigValues[key],
      );
      validationErrors.shared = {};
      validationErrors.scope = {};
    }
  },
);
</script>
