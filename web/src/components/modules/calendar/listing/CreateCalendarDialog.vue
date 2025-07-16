<script setup lang="ts">
import { ref, computed } from "vue";
import { useForm } from "vee-validate";
import { toTypedSchema } from "@vee-validate/zod";
import * as z from "zod";
import { toast } from "vue-sonner";
import { FolderOpen, Loader2 } from "lucide-vue-next";
import slugify from "slugify";

import CalendarService, {
  Calendar,
  CreateCalendarPayload,
} from "@/services/calendar.service.ts";
import { useOrganizationStore } from "@/stores/organization.store.ts";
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
  FormItem,
  FormLabel,
  FormMessage,
  FormField,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import OrganizationTagsInput from "@/components/common/CalendarTagInput.vue";

interface Props {
  open: boolean;
}

interface Emits {
  (e: "update:open", value: boolean): void;
  (e: "created", calendar: Calendar): void;
}

const { open } = defineProps<Props>();
const emit = defineEmits<Emits>();

const organizationStore = useOrganizationStore();
const calendarIcon = ref<string | null>(null);
const selectedFile = ref<File | null>(null);

const formSchema = toTypedSchema(
  z.object({
    name: z.string().min(1, "Calendar name is required").max(100),
    tags: z.array(z.string()).max(10, "Maximum 10 tags allowed"),
  }),
);

const { handleSubmit, isSubmitting, resetForm, values } = useForm({
  validationSchema: formSchema,
  initialValues: {
    name: "",
    tags: [],
  },
});

function handleFileChange(event: Event) {
  const files = (event.target as HTMLInputElement).files;
  if (!files || files.length === 0) return;
  selectedFile.value = files[0];
  calendarIcon.value = URL.createObjectURL(selectedFile.value);
}

function updateOpen(value: boolean) {
  emit("update:open", value);
  if (!value) {
    resetForm({ values: { name: "", tags: [] } });
    calendarIcon.value = null;
    selectedFile.value = null;
  }
}

const initials = computed(() => {
  if (!values.name) return "PR";
  return values.name.substring(0, 2).toUpperCase();
});

const onSubmit = handleSubmit(async (formValues) => {
  if (!organizationStore.currentOrganization?.id) {
    toast.error("No organization selected");
    return;
  }

  try {
    const payload: CreateCalendarPayload = {
      name: formValues.name.trim(),
      tags: formValues.tags,
      slug: slugify(formValues.name.trim()),
    };

    const createdCalendar = await CalendarService.create(
      organizationStore.currentOrganization.id,
      payload,
    );

    if (selectedFile.value) {
      try {
        await CalendarService.uploadCalendarIcon(
          organizationStore.currentOrganization.id,
          createdCalendar.id,
          selectedFile.value,
        );
      } catch {
        toast.error("Calendar created but icon upload failed");
      }
    }

    toast.success(`"${formValues.name}" was created successfully.`);
    emit("created", createdCalendar);
    updateOpen(false);
  } catch (error: any) {
    toast.error(
      error?.message || "Failed to create calendar. Please try again.",
    );
  }
});
</script>

<template>
  <Dialog :open="open" @update:open="updateOpen">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Create New Calendar</DialogTitle>
        <DialogDescription>
          Create a new calendar to organize your work and collaborate with your
          team.
        </DialogDescription>
      </DialogHeader>

      <form class="space-y-6" @submit.prevent="onSubmit">
        <div class="space-y-2">
          <label
            class="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
          >
            Calendar Icon
          </label>
          <div class="flex flex-col items-start space-y-4">
            <Avatar class="h-20 w-20 rounded-lg">
              <AvatarImage
                class="rounded-lg object-cover"
                :src="calendarIcon || ''"
                alt="Calendar Icon Preview"
              />
              <AvatarFallback class="rounded-lg bg-primary/10">
                <FolderOpen v-if="!values.name" class="h-8 w-8 text-primary" />
                <span v-else class="text-sm font-semibold">{{ initials }}</span>
              </AvatarFallback>
            </Avatar>

            <input
              type="file"
              accept="image/*"
              class="block cursor-pointer rounded-md border border-input bg-background px-3 py-1.5 text-sm shadow-sm file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              @change="handleFileChange"
            />
          </div>
        </div>

        <FormField v-slot="{ field, errorMessage }" name="name">
          <FormItem>
            <FormLabel>Calendar Name *</FormLabel>
            <FormControl>
              <Input
                placeholder="Enter calendar name"
                autocomplete="off"
                v-bind="field"
              />
            </FormControl>
            <FormMessage>{{ errorMessage }}</FormMessage>
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField, errorMessage }" name="tags">
          <FormItem>
            <FormLabel>Tags</FormLabel>
            <FormControl>
              <OrganizationTagsInput
                :model-value="componentField.modelValue"
                placeholder="Add tags..."
                :max-tags="10"
                class="w-full"
                @update:model-value="componentField['onUpdate:modelValue']"
              />
            </FormControl>
            <FormMessage>{{ errorMessage }}</FormMessage>
            <div class="text-xs text-muted-foreground">
              {{ componentField.modelValue?.length ?? 0 }}/10 tags
            </div>
          </FormItem>
        </FormField>

        <div class="flex justify-end gap-2 pt-4">
          <DialogClose as-child>
            <Button type="button" variant="outline" :disabled="isSubmitting">
              Cancel
            </Button>
          </DialogClose>
          <Button type="submit" :disabled="isSubmitting">
            <Loader2 v-if="isSubmitting" class="mr-2 h-4 w-4 animate-spin" />
            {{ isSubmitting ? "Creating..." : "Create Calendar" }}
          </Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>
</template>
