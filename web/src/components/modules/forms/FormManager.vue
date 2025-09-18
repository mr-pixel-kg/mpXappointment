<script setup lang="ts">
import { onMounted, ref, computed } from "vue";
import { useRouter, useRoute } from "vue-router";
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

import { useFormBuilderStore } from "@/stores/form-builder.store";
import formsService, { CreateFormDto, Form } from "@/services/forms.service";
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
const route = useRoute();
const formBuilderStore = useFormBuilderStore();

const forms = ref<Form[]>([]);
const loading = ref(false);
const error = ref("");
const searchQuery = ref("");
const sortBy = ref<"name" | "createdAt" | "updatedAt">("updatedAt");
const sortOrder = ref<"asc" | "desc">("desc");

const orgId = computed(() => route.params.orgId as string);

const filteredForms = computed(() => {
  let filtered = forms.value;

  if (searchQuery.value.trim()) {
    const query = searchQuery.value.toLowerCase();
    filtered = filtered.filter(
      (form) =>
        form.name.toLowerCase().includes(query) ||
        form.description?.toLowerCase().includes(query) ||
        form.id.toLowerCase().includes(query),
    );
  }

  filtered.sort((a, b) => {
    let aValue: any;
    let bValue: any;

    switch (sortBy.value) {
      case "name":
        aValue = a.name.toLowerCase();
        bValue = b.name.toLowerCase();
        break;
      case "createdAt":
        aValue = new Date(a.createdAt).getTime();
        bValue = new Date(b.createdAt).getTime();
        break;
      case "updatedAt":
        aValue = new Date(a.updatedAt).getTime();
        bValue = new Date(b.updatedAt).getTime();
        break;
      default:
        return 0;
    }

    if (aValue < bValue) return sortOrder.value === "asc" ? -1 : 1;
    if (aValue > bValue) return sortOrder.value === "asc" ? 1 : -1;
    return 0;
  });

  return filtered;
});

const showCreateDialog = ref(false);
const createFormData = ref({
  name: "",
  description: "",
});
const createFormError = ref("");
const creatingForm = ref(false);

const showDuplicateDialog = ref(false);
const duplicateFormData = ref({
  sourceFormId: "",
  sourceName: "",
});

const showDeleteDialog = ref(false);
const formToDelete = ref<string | null>(null);
const deletingForm = ref(false);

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

async function deleteForm(formId: string) {
  if (!orgId.value) return;

  try {
    await formsService.delete(orgId.value, formId);
    forms.value = forms.value.filter((form) => form.id !== formId);
  } catch (err: any) {
    error.value = "Failed to delete form";
    console.error(err);
    throw err;
  }
}

function updateSearchQuery(query: string | number) {
  searchQuery.value = String(query);
}

function updateSorting(by: typeof sortBy.value, order: typeof sortOrder.value) {
  sortBy.value = by;
  sortOrder.value = order;
}

function addForm(form: Form) {
  forms.value.unshift(form);
}

async function handleCreateForm() {
  if (!createFormData.value.name.trim()) {
    createFormError.value = "Form name is required";
    return;
  }

  creatingForm.value = true;
  createFormError.value = "";

  try {
    const request: CreateFormDto = {
      name: createFormData.value.name.trim(),
      description: createFormData.value.description.trim() || undefined,
      steps: [],
      isActive: true,
      isPublished: false,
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
          orgId: orgId.value,
          formId: newForm.id,
        },
      });
    }
  } catch (err: any) {
    createFormError.value = err.message || "Failed to create form";
  } finally {
    creatingForm.value = false;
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

function openDuplicateDialog(sourceFormId: string, sourceName: string) {
  duplicateFormData.value = {
    sourceFormId,
    sourceName,
  };
  showDuplicateDialog.value = true;
}

function openDeleteDialog(formId: string) {
  formToDelete.value = formId;
  showDeleteDialog.value = true;
}

function resetCreateForm() {
  createFormData.value = {
    name: "",
    description: "",
  };
  createFormError.value = "";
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

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

onMounted(() => {
  loadForms();
});
</script>

<template>
  <div class="h-full flex flex-col">
    <!-- Header -->
    <div
      class="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60"
    >
      <div class="flex h-16 items-center justify-between px-4 lg:px-6">
        <div>
          <h1 class="text-2xl font-bold">Form Library</h1>
          <p class="text-muted-foreground mt-1">
            Create and manage forms for your organization
          </p>
        </div>
        <Button @click="openCreateDialog">
          <Plus class="w-4 h-4 mr-2" />
          Create Form
        </Button>
      </div>
    </div>

    <div class="flex-1 overflow-hidden">
      <div class="h-full overflow-y-auto">
        <div class="p-4 lg:p-6 space-y-6">
          <div
            class="flex flex-col sm:flex-row items-start sm:items-center gap-4"
          >
            <div class="relative flex-1 max-w-md">
              <Search
                class="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground"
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
                    const strValue = String(value);
                    const [by, order] = strValue.split('-');
                    updateSorting(by as any, order as any);
                  }
                "
              >
                <SelectTrigger class="w-40">
                  <ArrowUpDown class="w-4 h-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="name-asc">Name A-Z</SelectItem>
                  <SelectItem value="name-desc">Name Z-A</SelectItem>
                  <SelectItem value="updatedAt-desc"
                    >Recently Updated</SelectItem
                  >
                  <SelectItem value="updatedAt-asc">Least Updated</SelectItem>
                  <SelectItem value="createdAt-desc"
                    >Recently Created</SelectItem
                  >
                  <SelectItem value="createdAt-asc">Oldest First</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div v-if="loading" class="flex items-center justify-center py-12">
            <div class="text-center">
              <div
                class="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"
              ></div>
              <p class="text-sm text-muted-foreground">Loading forms...</p>
            </div>
          </div>

          <!-- Error State -->
          <Alert v-else-if="error" variant="destructive">
            <AlertDescription>{{ error }}</AlertDescription>
          </Alert>

          <div
            v-else
            class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6"
          >
            <div
              v-if="filteredForms.length === 0 && !searchQuery"
              class="col-span-full"
            >
              <Card
                class="text-center py-12 bg-muted/20 border-2 border-dashed"
              >
                <CardContent class="pt-6">
                  <FileText
                    class="w-12 h-12 text-muted-foreground/40 mx-auto mb-4"
                  />
                  <h3 class="text-lg font-medium mb-2">No forms yet</h3>
                  <p class="text-muted-foreground mb-4">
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
                  <Search
                    class="w-12 h-12 text-muted-foreground/40 mx-auto mb-4"
                  />
                  <h3 class="text-lg font-medium mb-2">No forms found</h3>
                  <p class="text-muted-foreground mb-4">
                    Try adjusting your search query
                  </p>
                </CardContent>
              </Card>
            </div>

            <!-- Form Cards -->
            <Card
              v-for="form in filteredForms"
              :key="form.id"
              class="hover:shadow-lg transition-shadow duration-200 cursor-pointer"
              @click="editForm(form.id)"
            >
              <CardHeader class="pb-3">
                <div class="flex items-start justify-between">
                  <div class="flex-1 min-w-0">
                    <CardTitle class="text-lg font-semibold truncate">
                      {{ form.name }}
                    </CardTitle>
                    <p
                      class="text-sm text-muted-foreground font-mono bg-muted px-2 py-1 rounded mt-1 inline-block"
                    >
                      {{ form.id }}
                    </p>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger as-child>
                      <Button variant="ghost" size="sm" @click.stop>
                        <MoreHorizontal class="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem @click="editForm(form.id)">
                        <Edit class="w-4 h-4 mr-2" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        @click="openDuplicateDialog(form.id, form.name)"
                      >
                        <Copy class="w-4 h-4 mr-2" />
                        Duplicate
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        class="text-destructive focus:text-destructive"
                        @click="openDeleteDialog(form.id)"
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
                  v-if="form.description"
                  class="text-sm text-muted-foreground mb-3"
                >
                  {{ form.description }}
                </CardDescription>

                <div
                  class="flex items-center gap-4 text-xs text-muted-foreground"
                >
                  <div class="flex items-center gap-1">
                    <FileText class="w-3 h-3" />
                    {{ form.steps.length }} step{{
                      form.steps.length !== 1 ? "s" : ""
                    }}
                  </div>
                  <div class="flex items-center gap-1">
                    <Calendar class="w-3 h-3" />
                    {{
                      form.steps.reduce(
                        (sum, step) => sum + step.fields.length,
                        0,
                      )
                    }}
                    field{{
                      form.steps.reduce(
                        (sum, step) => sum + step.fields.length,
                        0,
                      ) !== 1
                        ? "s"
                        : ""
                    }}
                  </div>
                </div>
              </CardContent>

              <CardFooter class="pt-3 border-t">
                <div
                  class="w-full flex items-center justify-between text-xs text-muted-foreground"
                >
                  <div class="flex items-center gap-1">
                    <Clock class="w-3 h-3" />
                    Updated {{ formatDate(form.updatedAt) }}
                  </div>
                </div>
              </CardFooter>
            </Card>
          </div>
        </div>
      </div>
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
            <Label for="form-name">Name</Label>
            <Input
              id="form-name"
              v-model="createFormData.name"
              placeholder="Appointment Booking Form"
            />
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
          <DialogDescription>
            This feature is coming soon. We'll add the ability to duplicate
            forms in a future update.
          </DialogDescription>
        </DialogHeader>

        <div class="space-y-4 text-center py-4">
          <Copy class="w-12 h-12 text-muted-foreground mx-auto" />
          <p class="text-sm text-muted-foreground">
            Duplicating "{{ duplicateFormData.sourceName }}"
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" @click="showDuplicateDialog = false">
            Close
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
