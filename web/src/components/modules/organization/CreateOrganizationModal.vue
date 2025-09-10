<script setup lang="ts">
import { useForm } from "vee-validate";
import { toTypedSchema } from "@vee-validate/zod";
import * as z from "zod";
import { toast } from "vue-sonner";
import { ref, computed } from "vue";
import { Loader2 } from "lucide-vue-next";
import slugify from "slugify";

import router from "@/routers";
import OrganizationService, {
  CreateOrganizationPayload,
} from "@/services/organization.service.ts";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";

const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{
  (e: "update:open", value: boolean): void;
  (e: "created"): void;
}>();

const profilePic = ref<string | null>(null);
const selectedFile = ref<File | null>(null);

function handleFileChange(event: Event) {
  const files = (event.target as HTMLInputElement).files;
  if (!files || files.length === 0) return;

  selectedFile.value = files[0];
  profilePic.value = URL.createObjectURL(selectedFile.value);
}

const formSchema = toTypedSchema(
  z.object({
    name: z.string().nonempty("Organization name is required"),
    description: z.string().optional(),
    color: z.string().min(1, "Color is required"),
  }),
);

const { handleSubmit, isSubmitting, resetForm, values } = useForm({
  validationSchema: formSchema,
  initialValues: {
    name: undefined,
    description: undefined,
    color: "#c7d400",
  },
});

const initials = computed(() => {
  if (!values.name) return "OR";
  return values.name.substring(0, 2).toUpperCase();
});

function updateOpen(value: boolean) {
  emit("update:open", value);
  resetForm({
    values: {
      name: undefined,
      description: undefined,
      color: "#c7d400",
    },
  });
}

const onSubmit = handleSubmit(async (formValues) => {
  try {
    const payload: CreateOrganizationPayload = {
      name: formValues.name.trim(),
      slug: slugify(formValues.name),
      description: formValues.description?.trim() || undefined,
      color: formValues.color,
    };

    const createdOrg = await OrganizationService.create(payload);

    if (selectedFile.value) {
      await OrganizationService.updateProfilePicture(
        createdOrg.id,
        selectedFile.value,
      );
    }

    toast.success(`"${formValues.name}" was created successfully.`);

    await router.push({
      name: "Organization",
      params: { orgId: createdOrg.id },
    });

    emit("created");
    emit("update:open", false);

    resetForm({
      values: {
        name: undefined,
        description: undefined,
        color: "#c7d400",
      },
    });

    profilePic.value = null;
    selectedFile.value = null;
  } catch (error: any) {
    toast.error(error?.message || "Something went wrong. Please try again.");
  }
});
</script>

<template>
  <Dialog :open="props.open" @update:open="updateOpen">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Create Organization</DialogTitle>
        <DialogDescription>
          Create a new organization to manage your team and calendars
        </DialogDescription>
      </DialogHeader>

      <form class="space-y-4" @submit.prevent="onSubmit">
        <FormField name="avatar">
          <FormItem>
            <FormLabel>Avatar</FormLabel>
            <FormControl>
              <div class="flex flex-col items-start space-y-4">
                <Avatar class="h-32 w-32 rounded-lg">
                  <AvatarImage
                    class="rounded-none"
                    :src="profilePic || ''"
                    alt="Avatar Preview"
                  />
                  <AvatarFallback class="rounded-none">
                    {{ initials }}
                  </AvatarFallback>
                </Avatar>

                <input
                  type="file"
                  accept="image/*"
                  class="block cursor-pointer rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm shadow-sm placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-primary-600 focus:border-primary-600"
                  @change="handleFileChange"
                />
              </div>
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="name">
          <FormItem>
            <FormLabel>Name</FormLabel>
            <FormControl>
              <Input
                placeholder="Organization name"
                autocomplete="organization"
                v-bind="componentField"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="description">
          <FormItem>
            <FormLabel>Description</FormLabel>
            <FormControl>
              <Textarea
                placeholder="Brief description (optional)"
                rows="3"
                v-bind="componentField"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
        <FormField v-slot="{ componentField }" name="color">
          <FormItem>
            <FormLabel>Color</FormLabel>
            <FormControl>
              <input
                type="color"
                class="h-10 w-20 rounded-md border px-2"
                v-bind="componentField"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
        <div class="flex justify-end gap-2 pt-2">
          <DialogClose as-child>
            <Button type="button" variant="outline"> Cancel </Button>
          </DialogClose>
          <Button type="submit" :disabled="isSubmitting">
            <Loader2 v-if="isSubmitting" class="mr-2 h-4 w-4 animate-spin" />
            {{ isSubmitting ? "Creating..." : "Create Organization" }}
          </Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>
</template>
