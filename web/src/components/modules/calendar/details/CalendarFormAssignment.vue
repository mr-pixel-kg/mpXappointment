<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { toast } from "vue-sonner";
import { Edit, FileText, Plus, Settings, Trash2 } from "lucide-vue-next";

import formsService, { Form } from "@/services/forms.service";
import type { Calendar } from "@/services/calendar.service";
import calendarService from "@/services/calendar.service";
import { useAuthStore } from "@/stores/auth.store";
import { ContributorRole } from "@/services/contributor.service";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

// Local state for forms
const forms = ref<Form[]>([]);
const loading = ref(false);
const error = ref("");

// Load forms using service directly
async function loadForms() {
  if (!orgId.value) return;

  loading.value = true;
  error.value = "";
  try {
    forms.value = await formsService.getAll(orgId.value);
  } catch (err: any) {
    error.value = "Failed to load forms";
    console.error(err);
  } finally {
    loading.value = false;
  }
}

const calendar = ref<Calendar | null>(null);
const calendarLoading = ref(true);
const assigningForm = ref(false);
const unassigningForm = ref(false);
const showUnassignDialog = ref(false);

const orgId = computed(() => route.params.orgId as string);
const calendarId = computed(() => route.params.calendarId as string);

const currentUserRole = computed(() => {
  if (!calendar.value || !authStore.user) return null;
  const contributor = calendar.value.contributors?.find(
    (c) => c.membership?.user?.id === authStore.user?.id,
  );
  return contributor?.role ?? null;
});

const canManageForms = computed(() => {
  const role = currentUserRole.value;
  return role === ContributorRole.CREATOR || role === ContributorRole.MANAGER;
});

const assignedForm = computed(() => {
  return calendar.value?.form || null;
});

const availableForms = computed(() => {
  return forms.value.filter(
    (form) => !calendar.value?.form || form.id !== calendar.value.form.id,
  );
});

const hasAssignedForm = computed(() => Boolean(calendar.value?.form));

async function loadCalendar() {
  calendarLoading.value = true;
  try {
    calendar.value = await calendarService.getById(
      orgId.value,
      calendarId.value,
    );
  } catch {
    toast.error("Failed to load calendar");
  } finally {
    calendarLoading.value = false;
  }
}

async function assignForm(formId: string) {
  assigningForm.value = true;
  try {
    calendar.value = await calendarService.assignForm(
      orgId.value,
      calendarId.value,
      formId,
    );
    toast.success("Form assigned successfully");
  } catch {
    toast.error("Failed to assign form");
  } finally {
    assigningForm.value = false;
  }
}

async function unassignForm() {
  unassigningForm.value = true;
  try {
    const updatedCalendar = await calendarService.unassignForm(
      orgId.value,
      calendarId.value,
    );
    calendar.value = updatedCalendar;
    showUnassignDialog.value = false;
    toast.success("Form unassigned successfully");
  } catch {
    toast.error("Failed to unassign form");
  } finally {
    unassigningForm.value = false;
  }
}

function createNewForm() {
  router.push({
    name: "FormsLibrary",
    params: { orgId: orgId.value },
  });
}

function editForm(formId: string) {
  router.push({
    name: "FormBuilder",
    params: {
      orgId: orgId.value,
      formId,
    },
  });
}

onMounted(() => {
  Promise.all([loadCalendar(), loadForms()]);
});
</script>

<template>
  <div class="calendar-form-assignment space-y-6">
    <!-- Header -->
    <div
      class="flex items-center justify-between border-b border-gray-200 pb-4"
    >
      <div>
        <h2 class="text-xl font-semibold text-gray-900">Form Assignment</h2>
        <p class="text-gray-600 mt-1">
          Assign a form to collect information during booking
        </p>
      </div>

      <Button :disabled="!canManageForms" @click="createNewForm">
        <Plus class="w-4 h-4 mr-2" />
        Create New Form
      </Button>
    </div>

    <!-- Loading State -->
    <div
      v-if="calendarLoading || loading"
      class="flex items-center justify-center py-12"
    >
      <div class="text-center">
        <div
          class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"
        ></div>
        <p class="text-gray-600">Loading...</p>
      </div>
    </div>

    <!-- Error State -->
    <Alert v-else-if="error" variant="destructive">
      <AlertDescription>{{ error }}</AlertDescription>
    </Alert>

    <!-- Content -->
    <div v-else class="space-y-6">
      <!-- Currently Assigned Form -->
      <div v-if="hasAssignedForm && assignedForm">
        <h3 class="text-lg font-medium text-gray-900 mb-4">Assigned Form</h3>

        <Card>
          <CardHeader>
            <div class="flex items-start justify-between">
              <div class="flex-1">
                <CardTitle class="flex items-center gap-2">
                  {{ assignedForm.name }}
                  <Badge variant="secondary">Active</Badge>
                </CardTitle>
                <CardDescription class="mt-1">
                  <span class="font-mono text-xs bg-gray-100 px-2 py-1 rounded">
                    {{ assignedForm.id }}
                  </span>
                </CardDescription>
                <CardDescription v-if="assignedForm.description" class="mt-2">
                  {{ assignedForm.description }}
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent>
            <div class="flex items-center gap-4 text-sm text-gray-600 mb-4">
              <div class="flex items-center gap-1">
                <FileText class="w-4 h-4" />
                {{ assignedForm.steps.length }} step{{
                  assignedForm.steps.length !== 1 ? "s" : ""
                }}
              </div>
              <div class="flex items-center gap-1">
                <Settings class="w-4 h-4" />
                {{
                  assignedForm.steps.reduce(
                    (sum, step) => sum + (step.fields?.length || 0),
                    0,
                  )
                }}
                field{{
                  assignedForm.steps.reduce(
                    (sum, step) => sum + (step.fields?.length || 0),
                    0,
                  ) !== 1
                    ? "s"
                    : ""
                }}
              </div>
            </div>

            <div class="flex items-center gap-2">
              <Button
                size="sm"
                :disabled="!canManageForms"
                @click="editForm(assignedForm.id)"
              >
                <Edit class="w-4 h-4 mr-2" />
                Edit Form
              </Button>

              <Button
                size="sm"
                variant="outline"
                :disabled="!canManageForms"
                @click="showUnassignDialog = true"
              >
                <Trash2 class="w-4 h-4 mr-2" />
                Unassign
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <!-- No Form Assigned -->
      <div v-else class="space-y-4">
        <h3 class="text-lg font-medium text-gray-900">No Form Assigned</h3>

        <!-- Available Forms -->
        <div v-if="availableForms.length > 0">
          <p class="text-gray-600 mb-4">
            Choose a form to assign to this calendar:
          </p>

          <div class="space-y-4">
            <Card
              v-for="form in availableForms"
              :key="form.id"
              :class="{
                'cursor-pointer': canManageForms,
                'opacity-60': !canManageForms,
              }"
              @click="canManageForms ? assignForm(form.id) : null"
            >
              <CardContent class="p-4">
                <div class="flex items-center justify-between">
                  <div class="flex-1">
                    <h4 class="font-medium text-gray-900">
                      {{ form.name }}
                    </h4>
                    <p class="text-sm text-gray-500 font-mono mt-1">
                      {{ form.id }}
                    </p>
                    <p
                      v-if="form.description"
                      class="text-sm text-gray-600 mt-2"
                    >
                      {{ form.description }}
                    </p>

                    <div
                      class="flex items-center gap-4 text-xs text-gray-500 mt-2"
                    >
                      <span>{{ form.steps.length }} steps</span>
                      <span
                        >{{
                          form.steps.reduce(
                            (sum, step) => sum + (step.fields?.length || 0),
                            0,
                          )
                        }}
                        fields</span
                      >
                    </div>
                  </div>

                  <div class="flex items-center gap-2">
                    <Button
                      size="sm"
                      :disabled="assigningForm || !canManageForms"
                      @click.stop="assignForm(form.id)"
                    >
                      <Plus v-if="!assigningForm" class="w-4 h-4 mr-2" />
                      <div
                        v-else
                        class="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent"
                      ></div>
                      {{ assigningForm ? "Assigning..." : "Assign" }}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <!-- No Forms Available -->
        <div
          v-else
          class="text-center py-12 border-2 border-dashed border-gray-200 rounded-lg"
        >
          <FileText class="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h4 class="text-lg font-medium text-gray-900 mb-2">
            No Forms Available
          </h4>
          <p class="text-gray-600 mb-4">
            You need to create a form before you can assign it to this calendar
          </p>
          <Button :disabled="!canManageForms" @click="createNewForm">
            <Plus class="w-4 h-4 mr-2" />
            Create First Form
          </Button>
        </div>
      </div>
    </div>

    <!-- Unassign Confirmation Dialog -->
    <Dialog v-model:open="showUnassignDialog">
      <DialogContent class="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Unassign Form</DialogTitle>
          <DialogDescription>
            Are you sure you want to unassign "{{ assignedForm?.name }}" from
            this calendar? Users will no longer need to fill out this form when
            booking.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button variant="outline" @click="showUnassignDialog = false">
            Cancel
          </Button>
          <Button
            variant="destructive"
            :disabled="unassigningForm"
            @click="unassignForm"
          >
            <Trash2 v-if="!unassigningForm" class="w-4 h-4 mr-2" />
            <div
              v-else
              class="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent"
            ></div>
            {{ unassigningForm ? "Unassigning..." : "Unassign" }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
