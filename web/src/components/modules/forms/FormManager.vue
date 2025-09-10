<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { storeToRefs } from "pinia";
import { toast } from "vue-sonner";
import {
  Search,
  Plus,
  FileText,
  Edit,
  Copy,
  Trash2,
  MoreHorizontal,
  Calendar,
  Clock,
  ArrowUpDown,
} from "lucide-vue-next";

import {
  useFormManagerStore,
  useFormBuilderStore,
} from "@/stores/form-builder.store";
import { CreateFormRequest } from "@/services/forms.service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";

const router = useRouter();
const formManagerStore = useFormManagerStore();
const formBuilderStore = useFormBuilderStore();

const { filteredForms, loading, error, searchQuery, sortBy, sortOrder } =
  storeToRefs(formManagerStore);

const { loadForms, deleteForm, updateSearchQuery, updateSorting, addForm } =
  formManagerStore;

const showCreateDialog = ref(false);
const createFormData = ref({
  formId: "",
  title: "",
  description: "",
});
const createFormError = ref("");
const creatingForm = ref(false);

const showDuplicateDialog = ref(false);
const duplicateFormData = ref({
  sourceFormId: "",
  newFormId: "",
  newTitle: "",
});
const duplicatingForm = ref(false);

const showDeleteDialog = ref(false);
const formToDelete = ref<string | null>(null);
const deletingForm = ref(false);

async function handleCreateForm() {
  if (
    !createFormData.value.formId.trim() ||
    !createFormData.value.title.trim()
  ) {
    createFormError.value = "Form ID and title are required";
    return;
  }

  creatingForm.value = true;
  createFormError.value = "";

  try {
    const request: CreateFormRequest = {
      formId: createFormData.value.formId.trim(),
      title: createFormData.value.title.trim(),
      description: createFormData.value.description.trim() || undefined,
      steps: [],
    };

    const newForm = await formBuilderStore.createForm(request);
    if (newForm) {
      addForm(newForm);
      toast.success("Form created successfully");
      showCreateDialog.value = false;
      resetCreateForm();

      router.push({
        name: "FormBuilder",
        params: {
          orgId: formManagerStore.orgId,
          formId: newForm.formId,
        },
      });
    }
  } catch (err: any) {
    createFormError.value = err.message || "Failed to create form";
  } finally {
    creatingForm.value = false;
  }
}

async function handleDuplicateForm() {
  if (!duplicateFormData.value.newFormId.trim()) {
    return;
  }

  duplicatingForm.value = true;

  try {
    const duplicatedForm = await formBuilderStore.duplicateForm(
      duplicateFormData.value.newFormId.trim(),
      duplicateFormData.value.newTitle.trim() || undefined,
    );

    if (duplicatedForm) {
      addForm(duplicatedForm);
      toast.success("Form duplicated successfully");
      showDuplicateDialog.value = false;
      resetDuplicateForm();
    }
  } catch (err: any) {
    toast.error(err.message || "Failed to duplicate form");
  } finally {
    duplicatingForm.value = false;
  }
}

async function handleDeleteForm() {
  if (!formToDelete.value) return;

  deletingForm.value = true;

  try {
    await deleteForm(formToDelete.value);
    toast.success("Form deleted successfully");
    showDeleteDialog.value = false;
    formToDelete.value = null;
  } catch (err: any) {
    toast.error(err.message || "Failed to delete form");
  } finally {
    deletingForm.value = false;
  }
}

function openCreateDialog() {
  resetCreateForm();
  showCreateDialog.value = true;
}

function openDuplicateDialog(sourceFormId: string, sourceTitle: string) {
  duplicateFormData.value = {
    sourceFormId,
    newFormId: `${sourceFormId}-copy`,
    newTitle: `${sourceTitle} (Copy)`,
  };
  showDuplicateDialog.value = true;
}

function openDeleteDialog(formId: string) {
  formToDelete.value = formId;
  showDeleteDialog.value = true;
}

function resetCreateForm() {
  createFormData.value = {
    formId: "",
    title: "",
    description: "",
  };
  createFormError.value = "";
}

function resetDuplicateForm() {
  duplicateFormData.value = {
    sourceFormId: "",
    newFormId: "",
    newTitle: "",
  };
}

function editForm(formId: string) {
  router.push({
    name: "FormBuilder",
    params: {
      orgId: formManagerStore.orgId,
      formId,
    },
  });
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function generateSlug(title: string) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function onTitleChange() {
  if (!createFormData.value.formId && createFormData.value.title) {
    createFormData.value.formId = `form/${generateSlug(createFormData.value.title)}`;
  }
}

onMounted(() => {
  loadForms();
});
</script>

<template>
  <div class="form-manager p-6 space-y-6">
    <!-- Header -->
    <div
      class="flex items-center justify-between border-b border-gray-200 pb-4"
    >
      <div>
        <h1 class="text-2xl font-bold text-gray-900">Form Library</h1>
        <p class="text-gray-600 mt-1">
          Create and manage forms for your organization
        </p>
      </div>
      <Button @click="openCreateDialog">
        <Plus class="w-4 h-4 mr-2" />
        Create Form
      </Button>
    </div>

    <!-- Search and Filter Bar -->
    <div class="flex items-center justify-between gap-4">
      <div class="relative flex-1 max-w-md">
        <Search
          class="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400"
        />
        <Input
          :model-value="searchQuery"
          placeholder="Search forms..."
          class="pl-10"
          @update:model-value="updateSearchQuery"
        />
      </div>

      <div class="flex items-center gap-2">
        <Select
          :model-value="`${sortBy}-${sortOrder}`"
          @update:model-value="
            (value) => {
              const [by, order] = value.split('-');
              updateSorting(by as any, order as any);
            }
          "
        >
          <SelectTrigger class="w-40">
            <ArrowUpDown class="w-4 h-4 mr-2" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="title-asc">Title A-Z</SelectItem>
            <SelectItem value="title-desc">Title Z-A</SelectItem>
            <SelectItem value="updatedAt-desc">Recently Updated</SelectItem>
            <SelectItem value="updatedAt-asc">Least Updated</SelectItem>
            <SelectItem value="createdAt-desc">Recently Created</SelectItem>
            <SelectItem value="createdAt-asc">Oldest First</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="flex items-center justify-center py-12">
      <div class="text-center">
        <div
          class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"
        ></div>
        <p class="text-sm text-gray-600">Loading forms...</p>
      </div>
    </div>

    <!-- Error State -->
    <Alert v-if="error" variant="destructive" class="mb-6">
      <AlertDescription>{{ error }}</AlertDescription>
    </Alert>

    <!-- Forms Grid -->
    <div
      v-if="!loading"
      class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
    >
      <!-- Empty State -->
      <div
        v-if="filteredForms.length === 0 && !searchQuery"
        class="col-span-full"
      >
        <Card
          class="text-center py-12 bg-gray-50 border-2 border-dashed border-gray-300"
        >
          <CardContent class="pt-6">
            <FileText class="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 class="text-lg font-medium text-gray-900 mb-2">No forms yet</h3>
            <p class="text-gray-600 mb-4">
              Get started by creating your first form
            </p>
            <Button @click="openCreateDialog">
              <Plus class="w-4 h-4 mr-2" />
              Create First Form
            </Button>
          </CardContent>
        </Card>
      </div>

      <!-- No Search Results -->
      <div
        v-else-if="filteredForms.length === 0 && searchQuery"
        class="col-span-full"
      >
        <Card class="text-center py-12">
          <CardContent class="pt-6">
            <Search class="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 class="text-lg font-medium text-gray-900 mb-2">
              No forms found
            </h3>
            <p class="text-gray-600 mb-4">Try adjusting your search query</p>
          </CardContent>
        </Card>
      </div>

      <!-- Form Cards -->
      <Card
        v-for="form in filteredForms"
        :key="form.id"
        class="hover:shadow-lg transition-shadow duration-200"
      >
        <CardHeader class="pb-3">
          <div class="flex items-start justify-between">
            <div class="flex-1 min-w-0">
              <CardTitle class="text-lg font-semibold text-gray-900 truncate">
                {{ form.definition.title }}
              </CardTitle>
              <p
                class="text-sm text-gray-500 font-mono bg-gray-100 px-2 py-1 rounded mt-1 inline-block"
              >
                {{ form.formId }}
              </p>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger as-child>
                <Button variant="ghost" size="sm">
                  <MoreHorizontal class="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem @click="editForm(form.formId)">
                  <Edit class="w-4 h-4 mr-2" />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem
                  @click="
                    openDuplicateDialog(form.formId, form.definition.title)
                  "
                >
                  <Copy class="w-4 h-4 mr-2" />
                  Duplicate
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  class="text-red-600"
                  @click="openDeleteDialog(form.formId)"
                >
                  <Trash2 class="w-4 h-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardHeader>

        <CardContent class="pb-3">
          <CardDescription
            v-if="form.definition.description"
            class="text-sm text-gray-600 mb-3"
          >
            {{ form.definition.description }}
          </CardDescription>

          <div class="flex items-center gap-4 text-xs text-gray-500">
            <div class="flex items-center gap-1">
              <FileText class="w-3 h-3" />
              {{ form.definition.steps.length }} step{{
                form.definition.steps.length !== 1 ? "s" : ""
              }}
            </div>
            <div class="flex items-center gap-1">
              <Calendar class="w-3 h-3" />
              {{
                form.definition.steps.reduce(
                  (sum, step) => sum + step.fields.length,
                  0,
                )
              }}
              field{{
                form.definition.steps.reduce(
                  (sum, step) => sum + step.fields.length,
                  0,
                ) !== 1
                  ? "s"
                  : ""
              }}
            </div>
          </div>
        </CardContent>

        <CardFooter class="pt-3 border-t border-gray-100">
          <div
            class="w-full flex items-center justify-between text-xs text-gray-500"
          >
            <div class="flex items-center gap-1">
              <Clock class="w-3 h-3" />
              Updated {{ formatDate(form.updatedAt) }}
            </div>
          </div>
        </CardFooter>
      </Card>
    </div>

    <!-- Create Form Dialog -->
    <Dialog v-model:open="showCreateDialog">
      <DialogContent class="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create New Form</DialogTitle>
          <DialogDescription>
            Create a new form for your organization
          </DialogDescription>
        </DialogHeader>

        <div class="space-y-4">
          <div class="space-y-2">
            <Label for="form-title">Title</Label>
            <Input
              id="form-title"
              v-model="createFormData.title"
              placeholder="Appointment Booking Form"
              @input="onTitleChange"
            />
          </div>

          <div class="space-y-2">
            <Label for="form-id">Form ID</Label>
            <Input
              id="form-id"
              v-model="createFormData.formId"
              placeholder="form/appointment-booking"
              class="font-mono text-sm"
            />
            <p class="text-xs text-gray-500">
              Unique identifier for this form (letters, numbers, hyphens, and
              slashes only)
            </p>
          </div>

          <div class="space-y-2">
            <Label for="form-description">Description (Optional)</Label>
            <Textarea
              id="form-description"
              v-model="createFormData.description"
              placeholder="Brief description of this form's purpose"
              rows="3"
            />
          </div>

          <Alert v-if="createFormError" variant="destructive">
            <AlertDescription>{{ createFormError }}</AlertDescription>
          </Alert>
        </div>

        <DialogFooter>
          <Button variant="outline" @click="showCreateDialog = false">
            Cancel
          </Button>
          <Button :disabled="creatingForm" @click="handleCreateForm">
            <Plus v-if="!creatingForm" class="w-4 h-4 mr-2" />
            <div
              v-else
              class="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent"
            ></div>
            {{ creatingForm ? "Creating..." : "Create Form" }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- Duplicate Form Dialog -->
    <Dialog v-model:open="showDuplicateDialog">
      <DialogContent class="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Duplicate Form</DialogTitle>
          <DialogDescription> Create a copy of this form </DialogDescription>
        </DialogHeader>

        <div class="space-y-4">
          <div class="space-y-2">
            <Label for="new-form-id">New Form ID</Label>
            <Input
              id="new-form-id"
              v-model="duplicateFormData.newFormId"
              placeholder="form/appointment-booking-copy"
              class="font-mono text-sm"
            />
          </div>

          <div class="space-y-2">
            <Label for="new-form-title">New Title (Optional)</Label>
            <Input
              id="new-form-title"
              v-model="duplicateFormData.newTitle"
              placeholder="Leave empty to keep original title"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" @click="showDuplicateDialog = false">
            Cancel
          </Button>
          <Button :disabled="duplicatingForm" @click="handleDuplicateForm">
            <Copy v-if="!duplicatingForm" class="w-4 h-4 mr-2" />
            <div
              v-else
              class="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent"
            ></div>
            {{ duplicatingForm ? "Duplicating..." : "Duplicate" }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <!-- Delete Confirmation Dialog -->
    <Dialog v-model:open="showDeleteDialog">
      <DialogContent class="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete Form</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete this form? This action cannot be
            undone.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button variant="outline" @click="showDeleteDialog = false">
            Cancel
          </Button>
          <Button
            variant="destructive"
            :disabled="deletingForm"
            @click="handleDeleteForm"
          >
            <Trash2 v-if="!deletingForm" class="w-4 h-4 mr-2" />
            <div
              v-else
              class="w-4 h-4 mr-2 animate-spin rounded-full border-2 border-white border-t-transparent"
            ></div>
            {{ deletingForm ? "Deleting..." : "Delete" }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
