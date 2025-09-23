<script setup lang="ts">
import { ref, onMounted, watch } from "vue";
import { Send, CheckCircle, XCircle, Calendar, Loader2 } from "lucide-vue-next";

import FormsService, { type FormStats } from "@/services/forms.service";
import { useOrganizationStore } from "@/stores/organization.store";

interface Props {
  formId: string;
}

const props = defineProps<Props>();

const organizationStore = useOrganizationStore();
const stats = ref<FormStats>({
  total: 0,
  submitted: 0,
  completed: 0,
  failed: 0,
  calendarAssignments: 0,
});
const loading = ref(false);
const error = ref<string | null>(null);

const fetchStats = async () => {
  console.log("FormStatsHeader fetchStats called", {
    formId: props.formId,
    orgId: organizationStore.currentOrganization?.id,
  });

  if (!props.formId || !organizationStore.currentOrganization?.id) {
    console.log("FormStatsHeader: Missing required data, skipping fetch");
    return;
  }

  loading.value = true;
  error.value = null;

  try {
    console.log("FormStatsHeader: Making API call...");
    const result = await FormsService.getSubmissionStats(
      organizationStore.currentOrganization.id,
      props.formId,
    );
    console.log("FormStatsHeader: API response:", result);
    stats.value = result;
  } catch (err: any) {
    error.value = err.message || "Failed to fetch stats";
    console.error("Failed to fetch form stats:", err);
  } finally {
    loading.value = false;
  }
};

onMounted(fetchStats);
watch(() => props.formId, fetchStats);
</script>

<template>
  <div class="border-b bg-muted/10 p-3 lg:p-4">
    <div class="grid grid-cols-2 gap-2 lg:gap-3">
      <div
        class="flex items-center gap-2 lg:gap-3 p-2 lg:p-3 bg-background border rounded-lg"
      >
        <div
          class="w-6 h-6 lg:w-8 lg:h-8 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0"
        >
          <Send class="w-3 h-3 lg:w-4 lg:h-4 text-blue-600" />
        </div>
        <div class="min-w-0">
          <p class="text-sm lg:text-lg font-semibold">
            <Loader2 v-if="loading" class="w-4 h-4 animate-spin inline" />
            <span v-else>{{ stats.submitted }}</span>
          </p>
          <p class="text-xs text-muted-foreground">Submitted</p>
        </div>
      </div>

      <div
        class="flex items-center gap-2 lg:gap-3 p-2 lg:p-3 bg-background border rounded-lg"
      >
        <div
          class="w-6 h-6 lg:w-8 lg:h-8 bg-emerald-100 rounded-lg flex items-center justify-center flex-shrink-0"
        >
          <CheckCircle class="w-3 h-3 lg:w-4 lg:h-4 text-emerald-600" />
        </div>
        <div class="min-w-0">
          <p class="text-sm lg:text-lg font-semibold">
            <Loader2 v-if="loading" class="w-4 h-4 animate-spin inline" />
            <span v-else>{{ stats.completed }}</span>
          </p>
          <p class="text-xs text-muted-foreground">Completed</p>
        </div>
      </div>

      <div
        class="flex items-center gap-2 lg:gap-3 p-2 lg:p-3 bg-background border rounded-lg"
      >
        <div
          class="w-6 h-6 lg:w-8 lg:h-8 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0"
        >
          <XCircle class="w-3 h-3 lg:w-4 lg:h-4 text-red-600" />
        </div>
        <div class="min-w-0">
          <p class="text-sm lg:text-lg font-semibold">
            <Loader2 v-if="loading" class="w-4 h-4 animate-spin inline" />
            <span v-else>{{ stats.failed }}</span>
          </p>
          <p class="text-xs text-muted-foreground">Failed</p>
        </div>
      </div>

      <div
        class="flex items-center gap-2 lg:gap-3 p-2 lg:p-3 bg-background border rounded-lg"
      >
        <div
          class="w-6 h-6 lg:w-8 lg:h-8 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0"
        >
          <Calendar class="w-3 h-3 lg:w-4 lg:h-4 text-purple-600" />
        </div>
        <div class="min-w-0">
          <p class="text-sm lg:text-lg font-semibold">
            <Loader2 v-if="loading" class="w-4 h-4 animate-spin inline" />
            <span v-else>{{ stats.calendarAssignments }}</span>
          </p>
          <p class="text-xs text-muted-foreground">Calendars</p>
        </div>
      </div>
    </div>
  </div>
</template>
