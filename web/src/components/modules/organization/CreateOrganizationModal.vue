<script setup lang="ts">
import { useForm } from "vee-validate";
import { toTypedSchema } from "@vee-validate/zod";
import * as z from "zod";
import { toast } from "vue-sonner";
import { Loader2 } from "lucide-vue-next";

import { OrganizationService } from "@/services";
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
const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{
  (e: "update:open", value: boolean): void;
  (e: "created"): void;
}>();

const formSchema = toTypedSchema(
  z.object({
    name: z.string().nonempty("Organization name is required"),
    description: z.string().optional(),
  }),
);

const { handleSubmit, isSubmitting, resetForm } = useForm({
  validationSchema: formSchema,
  initialValues: {
    name: undefined,
    description: undefined,
  },
});

function updateOpen(value: boolean) {
  emit("update:open", value);
  if (!value) resetForm();
}
const onSubmit = handleSubmit(async (values) => {
  try {
    if (values.description && values.name) {
      await OrganizationService.createOrganization({
        name: values.name.trim(),
        description: values.description?.trim() || undefined,
      });
    }
    toast.success(`"${values.name}" was created successfully.`);
    emit("created");
    emit("update:open", false);
  } catch (error: any) {
    toast.error(
      error?.response?.data?.message ||
        "Something went wrong. Please try again.",
    );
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

        <div class="flex justify-end gap-2 pt-2">
          <DialogClose as-child>
            <Button type="button" variant="outline">Cancel</Button>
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
