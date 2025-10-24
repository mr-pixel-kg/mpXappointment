<script setup lang="ts">
import { Plus, X } from "lucide-vue-next";
import {
  LogicalOperator,
  ConditionGroup,
  ConditionRule,
  ComparisonOperator,
  FormStep,
} from "@/services/forms.service";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ConditionRuleVue from "./ConditionRule.vue";

interface Props {
  group: ConditionGroup;
  availableSteps: FormStep[];
  currentStepId?: string;
}

const props = defineProps<Props>();
const emit = defineEmits<{
  update: [group: ConditionGroup];
  remove: [];
}>();

function updateOperator(operator: any) {
  if (!operator || typeof operator !== "string") return;

  emit("update", {
    ...props.group,
    operator: operator as LogicalOperator,
  });
}

function addRule() {
  const newRule: ConditionRule = {
    sourceField: "",
    operator: ComparisonOperator.EQUALS,
    value: undefined,
  };

  emit("update", {
    ...props.group,
    rules: [...props.group.rules, newRule],
  });
}

function updateRule(index: number, rule: ConditionRule) {
  const updatedRules = [...props.group.rules];
  updatedRules[index] = rule;

  emit("update", {
    ...props.group,
    rules: updatedRules,
  });
}

function removeRule(index: number) {
  const updatedRules = [...props.group.rules];
  updatedRules.splice(index, 1);

  if (updatedRules.length === 0) {
    // If no rules left, remove the whole group
    emit("remove");
  } else {
    emit("update", {
      ...props.group,
      rules: updatedRules,
    });
  }
}
</script>

<template>
  <div class="border rounded-lg p-4 space-y-3 bg-card">
    <div class="flex items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <span class="text-sm text-muted-foreground">Match</span>
        <Select
          :model-value="group.operator"
          @update:model-value="updateOperator"
        >
          <SelectTrigger class="w-24">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem :value="LogicalOperator.AND">ALL</SelectItem>
            <SelectItem :value="LogicalOperator.OR">ANY</SelectItem>
          </SelectContent>
        </Select>
        <span class="text-sm text-muted-foreground">of the following:</span>
        <Badge variant="outline" class="ml-2">
          {{ group.rules.length }} rule{{ group.rules.length !== 1 ? "s" : "" }}
        </Badge>
      </div>

      <Button variant="ghost" size="icon" @click="emit('remove')">
        <X class="h-4 w-4" />
      </Button>
    </div>

    <div class="space-y-2">
      <ConditionRuleVue
        v-for="(rule, index) in group.rules"
        :key="index"
        :rule="rule"
        :available-steps="availableSteps"
        :current-step-id="currentStepId"
        @update="(updatedRule) => updateRule(index, updatedRule)"
        @remove="removeRule(index)"
      />

      <Button variant="outline" size="sm" class="w-full" @click="addRule">
        <Plus class="h-4 w-4 mr-2" />
        Add Rule
      </Button>
    </div>
  </div>
</template>
