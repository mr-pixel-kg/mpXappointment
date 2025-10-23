<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { useForm } from "vee-validate";
import { toTypedSchema } from "@vee-validate/zod";
import * as z from "zod";
import { toast } from "vue-sonner";
import slugify from "slugify";
import { WandSparkles, Trash2, AlertTriangle } from "lucide-vue-next";
import { useRouter } from "vue-router";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import OrganizationService from "@/services/organization.service";
import { useOrganizationStore } from "@/stores/organization.store";
import { useMembershipStore } from "@/stores/membership.store";
import { MembershipRole } from "@/services/membership.service";

const router = useRouter();
const organizationStore = useOrganizationStore();
const membershipStore = useMembershipStore();
const organization = computed(() => organizationStore.currentOrganization);
const organizationId = computed(() => organizationStore.currentOrgId);

const profilePic = ref("");
const selectedFile = ref<File | null>(null);

const showDeleteDialog = ref(false);
const deleteConfirmationText = ref("");
const isDeletingOrg = ref(false);

const isOwner = computed(() => {
  return membershipStore.currentMembership?.role === MembershipRole.OWNER;
});

const deleteConfirmationMatch = computed(() => {
  return deleteConfirmationText.value === organization.value?.name;
});

const formSchema = toTypedSchema(
  z.object({
    name: z.string().trim().optional(),
    slug: z.string().trim().optional(),
    description: z.string().trim().optional(),
    color: z
      .string()
      .regex(/^#[0-9A-Fa-f]{6}$/, "Please enter a valid hex color")
      .optional(),
  }),
);

const form = useForm({ validationSchema: formSchema });

const {
  handleSubmit,
  setValues,
  isSubmitting,
  values: formValues,
  resetForm,
} = form;

function getChangedFields(formData: any, originalData: any) {
  const changes: Record<string, any> = {};
  for (const [key, value] of Object.entries(formData)) {
    const trimmedValue = typeof value === "string" ? value.trim() : value;
    const originalValue = originalData[key];
    if (trimmedValue && trimmedValue !== originalValue) {
      changes[key] = trimmedValue;
    }
  }
  return changes;
}
watch(
  () => organization.value,
  (org) => {
    if (org) {
      resetForm({
        values: {
          color: org.color,
        },
      });
    }
  },
  { immediate: true },
);
function generateSlug() {
  if (formValues.name) {
    setValues({
      slug: slugify(formValues.name, { lower: true, strict: true }),
    });
  }
}
const onSubmit = handleSubmit(async (values) => {
  if (!organization.value || !organizationId.value) {
    toast.error("Organization not found");
    return;
  }

  const changes = getChangedFields(values, organization.value);
  const updatePromises: Promise<any>[] = [];

  if (Object.keys(changes).length > 0) {
    updatePromises.push(
      OrganizationService.update(organizationId.value, changes),
    );
  }

  if (selectedFile.value) {
    updatePromises.push(
      OrganizationService.updateProfilePicture(
        organizationId.value,
        selectedFile.value,
      ),
    );
  }

  if (updatePromises.length === 0) {
    toast.info("No changes to save");
    return;
  }

  await Promise.all(updatePromises);
  await organizationStore.loadOrganizations();

  const updatedFields = Object.keys(changes);
  const hasProfilePic = selectedFile.value !== null;

  let message = "Organization updated successfully!";
  if (updatedFields.length > 0 && hasProfilePic) {
    message = `Updated ${updatedFields.join(", ")} and profile picture`;
  } else if (updatedFields.length > 0) {
    message = `Updated ${updatedFields.join(", ")}`;
  } else if (hasProfilePic) {
    message = "Profile picture updated successfully!";
  }

  toast.success(message);
  selectedFile.value = null;
  profilePic.value = "";
  resetForm();
});

function handleFileChange(event: Event) {
  const file = (event.target as HTMLInputElement)?.files?.[0];
  if (file) {
    selectedFile.value = file;
    const reader = new FileReader();
    reader.onload = () => {
      profilePic.value = reader.result as string;
    };
    reader.readAsDataURL(file);
  }
}

function resetProfilePicture() {
  selectedFile.value = null;
  profilePic.value = "";
}

const hasChanges = computed(() => {
  if (!organization.value) return false;
  const changes = getChangedFields(formValues, organization.value);
  return Object.keys(changes).length > 0 || selectedFile.value !== null;
});

async function handleDeleteOrganization() {
  if (!organization.value || !organizationId.value) {
    toast.error("Organization not found");
    return;
  }

  if (!deleteConfirmationMatch.value) {
    toast.error("Please type the organization name to confirm deletion");
    return;
  }

  isDeletingOrg.value = true;

  try {
    await OrganizationService.deactivate(organizationId.value);
    toast.success(
      `Organization "${organization.value.name}" has been permanently deleted`,
    );

    showDeleteDialog.value = false;
    deleteConfirmationText.value = "";

    await organizationStore.loadOrganizations();
    router.push("/dashboard/organizations");
  } catch (error: any) {
    toast.error(error.message || "Failed to delete organization");
  } finally {
    isDeletingOrg.value = false;
  }
}

function openDeleteDialog() {
  deleteConfirmationText.value = "";
  showDeleteDialog.value = true;
}
</script>

<template>
  <div class="w-full max-w-2xl flex flex-col gap-5 mx-auto p-4">
    <Card>
      <CardHeader>
        <CardTitle class="text-2xl">Organization Settings</CardTitle>
        <CardDescription>
          Update your organization's public info and branding below.
        </CardDescription>
      </CardHeader>

      <form @submit="onSubmit">
        <CardContent class="grid gap-6">
          <div class="flex flex-col items-center gap-2">
            <label for="org-pfp" class="cursor-pointer group">
              <Avatar
                class="h-40 w-40 border rounded-lg group-hover:opacity-80 transition-all"
              >
                <AvatarImage
                  class="object-cover object-center"
                  :src="
                    selectedFile
                      ? profilePic
                      : (organization?.profilePicture?.url ?? '')
                  "
                  alt="Organization picture"
                />
                <AvatarFallback class="rounded-lg text-4xl">
                  {{ organization?.name?.charAt(0).toUpperCase() ?? "?" }}
                </AvatarFallback>
              </Avatar>
              <span
                class="text-xs text-gray-500 mt-2 group-hover:underline text-center block"
              >
                Click to select a new organization picture
              </span>
              <input
                id="org-pfp"
                type="file"
                accept="image/*"
                class="hidden"
                @change="handleFileChange"
              />
            </label>

            <div class="mt-2">
              <Button
                v-if="selectedFile"
                type="button"
                variant="outline"
                size="sm"
                @click="resetProfilePicture"
              >
                Cancel Picture Change
              </Button>
            </div>
          </div>

          <FormField v-slot="{ componentField }" name="name">
            <FormItem>
              <FormLabel>Name *</FormLabel>
              <FormControl>
                <Input
                  v-bind="componentField"
                  :placeholder="organization?.name ?? 'Organization Name'"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ componentField }" name="slug">
            <FormItem>
              <FormLabel>Slug *</FormLabel>
              <FormControl>
                <div class="flex gap-1">
                  <Input
                    type="text"
                    v-bind="componentField"
                    :placeholder="organization?.slug ?? 'Organization Slug'"
                  />
                  <Button type="button" @click="generateSlug"
                    ><WandSparkles
                  /></Button>
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ componentField }" name="description">
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Input
                  v-bind="componentField"
                  :placeholder="
                    organization?.description ?? 'Describe your organization...'
                  "
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ componentField }" name="color">
            <FormItem>
              <FormLabel>Brand Color</FormLabel>
              <FormControl>
                <div class="flex items-center gap-3">
                  <Input
                    type="color"
                    class="w-16 h-10 p-1 border-2"
                    v-bind="componentField"
                  />
                  <Input
                    type="text"
                    class="flex-1"
                    v-bind="componentField"
                    :placeholder="
                      organization?.color ?? 'Describe your organization...'
                    "
                    maxlength="7"
                  />
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
        </CardContent>

        <CardFooter class="flex flex-col mt-10 gap-2">
          <Button
            type="submit"
            class="w-full"
            :disabled="isSubmitting || !hasChanges"
          >
            {{ isSubmitting ? "Updating..." : "Update Organization" }}
          </Button>
        </CardFooter>
      </form>
    </Card>
    <Card v-if="isOwner" class="border-red-500">
      <CardHeader>
        <CardTitle class="text-2xl text-red-600">Danger Zone</CardTitle>
        <CardDescription>
          Be careful, this could ruin your day.
        </CardDescription>
      </CardHeader>

      <CardContent class="space-y-4">
        <Alert variant="destructive">
          <AlertTriangle class="h-4 w-4" />
          <AlertTitle>Delete Organization</AlertTitle>
          <AlertDescription>
            Permanently delete this organization, including all calendars,
            appointments, forms, and member access. This action cannot be
            undone.
          </AlertDescription>
        </Alert>

        <Button
          type="button"
          variant="destructive"
          class="w-full"
          @click="openDeleteDialog"
        >
          <Trash2 class="w-4 h-4 mr-2" />
          Delete Organization
        </Button>
      </CardContent>
    </Card>

    <Dialog v-model:open="showDeleteDialog">
      <DialogContent class="sm:max-w-md">
        <DialogHeader>
          <DialogTitle class="flex items-center gap-2 text-red-600">
            <AlertTriangle class="h-5 w-5" />
            Delete Organization
          </DialogTitle>
          <DialogDescription>
            This action cannot be undone. This will permanently delete the
            organization and all associated data.
          </DialogDescription>
        </DialogHeader>

        <div class="space-y-4 py-4">
          <Alert variant="destructive">
            <AlertTriangle class="h-4 w-4" />
            <AlertTitle>Warning</AlertTitle>
            <AlertDescription class="space-y-2">
              <p>Deleting this organization will:</p>
              <ul class="list-disc list-inside space-y-1 text-sm">
                <li>Remove all calendars and their configurations</li>
                <li>Delete all appointments and bookings</li>
                <li>Remove all forms and submissions</li>
                <li>Revoke access for all members</li>
                <li>Delete all associated files and data</li>
              </ul>
            </AlertDescription>
          </Alert>

          <div class="space-y-2">
            <label class="text-sm font-medium">
              Type <span class="font-bold">{{ organization?.name }}</span> to
              confirm:
            </label>
            <Input
              v-model="deleteConfirmationText"
              :placeholder="organization?.name"
              class="w-full"
              :disabled="isDeletingOrg"
            />
          </div>
        </div>

        <DialogFooter class="flex gap-2">
          <Button
            type="button"
            variant="outline"
            :disabled="isDeletingOrg"
            @click="showDeleteDialog = false"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            :disabled="!deleteConfirmationMatch || isDeletingOrg"
            @click="handleDeleteOrganization"
          >
            <Trash2 v-if="!isDeletingOrg" class="w-4 h-4 mr-2" />
            <span v-if="isDeletingOrg">Deleting...</span>
            <span v-else>Delete Organization</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
