<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { useForm } from "vee-validate";
import { toTypedSchema } from "@vee-validate/zod";
import * as z from "zod";
import { toast } from "vue-sonner";
import slugify from "slugify";
import { WandSparkles } from "lucide-vue-next";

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
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import OrganizationService from "@/services/organization.service";
import { useOrganizationStore } from "@/stores/organization.store";

const organizationStore = useOrganizationStore();
const organization = computed(() => organizationStore.currentOrganization);
const organizationId = computed(() => organizationStore.currentOrgId);

const profilePic = ref("");
const selectedFile = ref<File | null>(null);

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
</script>

<template>
  <div class="w-full max-w-2xl mx-auto p-4">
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
  </div>
</template>
