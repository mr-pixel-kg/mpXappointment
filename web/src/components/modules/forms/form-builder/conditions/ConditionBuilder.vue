<script setup lang="ts">
import { computed, ref } from "vue";
import { Plus, ChevronDown, ChevronRight } from "lucide-vue-next";
import {
  FieldConditions,
  ConditionGroup,
  LogicalOperator,
  ComparisonOperator,
  FormStep,
  ConditionRule,
} from "@/services/forms.service";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ConditionGroupVue from "./ConditionGroup.vue";

interface Props {
  conditions?: FieldConditions;
  availableSteps: FormStep[];
  currentStepId?: string;
}

const props = defineProps<Props>();
const emit = defineEmits<{
  update: [conditions: FieldConditions];
}>();

const isOpen = ref(false);
const activeTab = ref<"visibility" | "required" | "disabled">("visibility");

// Initialize empty conditions if not provided
const currentConditions = computed<FieldConditions>(() => {
  return (
    props.conditions || {
      visibility: [],
      required: [],
      disabled: [],
    }
  );
});

// Count total conditions
const totalConditions = computed(() => {
  const visibility = currentConditions.value.visibility?.length || 0;
  const required = currentConditions.value.required?.length || 0;
  const disabled = currentConditions.value.disabled?.length || 0;
  return visibility + required + disabled;
});

function createEmptyGroup(): ConditionGroup {
  const emptyRule: ConditionRule = {
    sourceField: "",
    operator: ComparisonOperator.EQUALS,
    value: undefined,
  };

  return {
    operator: LogicalOperator.AND,
    rules: [emptyRule],
  };
}

function addGroup(type: "visibility" | "required" | "disabled") {
  const newGroup = createEmptyGroup();
  const updated = { ...currentConditions.value };

  if (!updated[type]) {
    updated[type] = [];
  }

  updated[type] = [...(updated[type] || []), newGroup];
  emit("update", updated);
}

function updateGroup(
  type: "visibility" | "required" | "disabled",
  index: number,
  group: ConditionGroup,
) {
  const updated = { ...currentConditions.value };
  const groups = [...(updated[type] || [])];
  groups[index] = group;
  updated[type] = groups;
  emit("update", updated);
}

function removeGroup(
  type: "visibility" | "required" | "disabled",
  index: number,
) {
  const updated = { ...currentConditions.value };
  const groups = [...(updated[type] || [])];
  groups.splice(index, 1);
  updated[type] = groups.length > 0 ? groups : undefined;
  emit("update", updated);
}
</script>

<template>
  <div class="space-y-4">
    <Collapsible v-model:open="isOpen" class="space-y-2">
      <div class="flex items-center justify-between">
        <h3 class="text-base font-medium">Conditional Logic</h3>
        <div class="flex items-center gap-2">
          <Badge v-if="totalConditions > 0" variant="secondary">
            {{ totalConditions }} condition{{
              totalConditions !== 1 ? "s" : ""
            }}
          </Badge>
          <CollapsibleTrigger as-child>
            <Button variant="ghost" size="sm">
              <ChevronRight v-if="!isOpen" class="h-4 w-4" />
              <ChevronDown v-else class="h-4 w-4" />
              <span class="ml-1">{{ isOpen ? "Hide" : "Configure" }}</span>
            </Button>
          </CollapsibleTrigger>
        </div>
      </div>

      <CollapsibleContent class="space-y-4">
        <p class="text-sm text-muted-foreground">
          Control when this field is visible, required, or disabled based on
          other field values.
        </p>

        <Tabs v-model="activeTab" class="w-full">
          <TabsList class="grid w-full grid-cols-3">
            <TabsTrigger value="visibility">
              Visibility
              <Badge
                v-if="currentConditions.visibility?.length"
                variant="secondary"
                class="ml-2 h-5 px-1.5"
              >
                {{ currentConditions.visibility.length }}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="required">
              Required
              <Badge
                v-if="currentConditions.required?.length"
                variant="secondary"
                class="ml-2 h-5 px-1.5"
              >
                {{ currentConditions.required.length }}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="disabled">
              Disabled
              <Badge
                v-if="currentConditions.disabled?.length"
                variant="secondary"
                class="ml-2 h-5 px-1.5"
              >
                {{ currentConditions.disabled.length }}
              </Badge>
            </TabsTrigger>
          </TabsList>

          <!-- Visibility Tab -->
          <TabsContent value="visibility" class="space-y-3 mt-4">
            <div class="space-y-3">
              <ConditionGroupVue
                v-for="(group, index) in currentConditions.visibility"
                :key="index"
                :group="group"
                :available-steps="availableSteps"
                :current-step-id="currentStepId"
                @update="
                  (updatedGroup) =>
                    updateGroup('visibility', index, updatedGroup)
                "
                @remove="removeGroup('visibility', index)"
              />

              <div
                v-if="!currentConditions.visibility?.length"
                class="text-center py-6 text-muted-foreground text-sm border rounded-lg border-dashed"
              >
                No visibility conditions set. Field will always be visible.
              </div>

              <Button
                variant="outline"
                size="sm"
                class="w-full"
                @click="addGroup('visibility')"
              >
                <Plus class="h-4 w-4 mr-2" />
                Add Visibility Condition
              </Button>
            </div>

            <p class="text-xs text-muted-foreground">
              Multiple condition groups are combined with OR logic (any group
              can make the field visible).
            </p>
          </TabsContent>

          <!-- Required Tab -->
          <TabsContent value="required" class="space-y-3 mt-4">
            <div class="space-y-3">
              <ConditionGroupVue
                v-for="(group, index) in currentConditions.required"
                :key="index"
                :group="group"
                :available-steps="availableSteps"
                :current-step-id="currentStepId"
                @update="
                  (updatedGroup) => updateGroup('required', index, updatedGroup)
                "
                @remove="removeGroup('required', index)"
              />

              <div
                v-if="!currentConditions.required?.length"
                class="text-center py-6 text-muted-foreground text-sm border rounded-lg border-dashed"
              >
                No required conditions set. Use base "Required Field" setting
                above.
              </div>

              <Button
                variant="outline"
                size="sm"
                class="w-full"
                @click="addGroup('required')"
              >
                <Plus class="h-4 w-4 mr-2" />
                Add Required Condition
              </Button>
            </div>

            <p class="text-xs text-muted-foreground">
              When conditions are set, they override the base required setting.
              Multiple groups are combined with OR logic.
            </p>
          </TabsContent>

          <!-- Disabled Tab -->
          <TabsContent value="disabled" class="space-y-3 mt-4">
            <div class="space-y-3">
              <ConditionGroupVue
                v-for="(group, index) in currentConditions.disabled"
                :key="index"
                :group="group"
                :available-steps="availableSteps"
                :current-step-id="currentStepId"
                @update="
                  (updatedGroup) => updateGroup('disabled', index, updatedGroup)
                "
                @remove="removeGroup('disabled', index)"
              />

              <div
                v-if="!currentConditions.disabled?.length"
                class="text-center py-6 text-muted-foreground text-sm border rounded-lg border-dashed"
              >
                No disabled conditions set. Field will always be enabled.
              </div>

              <Button
                variant="outline"
                size="sm"
                class="w-full"
                @click="addGroup('disabled')"
              >
                <Plus class="h-4 w-4 mr-2" />
                Add Disabled Condition
              </Button>
            </div>

            <p class="text-xs text-muted-foreground">
              Multiple condition groups are combined with OR logic (any group
              can disable the field).
            </p>
          </TabsContent>
        </Tabs>
      </CollapsibleContent>
    </Collapsible>
  </div>
</template>
