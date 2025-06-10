<script setup lang="ts">
import { ref, watch, computed } from "vue";
import { X, Plus, Loader2 } from "lucide-vue-next";
import { toTypedSchema } from "@vee-validate/zod";
import { useForm } from "vee-validate";
import * as z from "zod";
import { toast } from "vue-sonner";

import { CalendarService } from "@/services";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

interface Props {
  open: boolean;
  orgId: string;
}

const props = defineProps<Props>();
const emit = defineEmits<{
  "update:open": [value: boolean];
  "calendar-created": [];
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
    name: z
      .string()
      .min(3, "Calendar name must be at least 3 characters")
      .max(100, "Calendar name must be less than 100 characters"),
    description: z
      .string()
      .max(500, "Description must be less than 500 characters")
      .optional(),
    isPublic: z.boolean().default(false),
  }),
);

const { handleSubmit, resetForm, values, isSubmitting } = useForm({
  validationSchema: formSchema,
  initialValues: {
    name: "",
    description: "",
    isPublic: false,
  },
});

const tags = ref<string[]>([]);
const newTag = ref("");

const initials = computed(() => {
  if (!values.name) return "CA";
  return values.name
    .split(" ")
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase()
    .slice(0, 2);
});

function addTag() {
  const tag = newTag.value.trim();
  if (tag && !tags.value.includes(tag) && tags.value.length < 10) {
    tags.value.push(tag);
    newTag.value = "";
  }
}

function removeTag(index: number) {
  tags.value.splice(index, 1);
}

function handleTagKeydown(event: KeyboardEvent) {
  if (event.key === "Enter") {
    event.preventDefault();
    addTag();
  }
}

function resetAllForm() {
  resetForm();
  tags.value = [];
  newTag.value = "";
  profilePic.value = null;
  selectedFile.value = null;
}

function updateOpen(value: boolean) {
  emit("update:open", value);
}

const onSubmit = handleSubmit(async (formValues) => {
  try {
    const createdCalendar = await CalendarService.createCalendar(props.orgId, {
      name: formValues.name.trim(),
      description: formValues.description?.trim() || undefined,
      isPublic: formValues.isPublic,
      tags: tags.value,
    });

    if (selectedFile.value) {
      await CalendarService.updateCalendarProfilePicture(
        createdCalendar.organization.id,
        createdCalendar.id,
        selectedFile.value,
      );
    }

    emit("calendar-created");
    resetAllForm();
  } catch (error) {
    toast.error((error as any)?.response?.data?.message?.[0] || error);
    console.error("Failed to create calendar:", error);
  }
});

watch(
  () => props.open,
  (newOpen) => {
    if (!newOpen) {
      resetAllForm();
    }
  },
);
</script>

<template>
  <Dialog :open="open" @update:open="updateOpen">
    <DialogContent class="sm:max-w-[500px]">
      <DialogHeader>
        <DialogTitle>Create New Calendar</DialogTitle>
        <DialogDescription>
          Create a new calendar to organize your events and schedules.
        </DialogDescription>
      </DialogHeader>

      <form class="space-y-6" @submit.prevent="onSubmit">
        <!-- Profile Picture Upload -->
        <FormField name="avatar">
          <FormItem>
            <FormLabel>Calendar Picture</FormLabel>
            <FormControl>
              <div class="flex flex-col items-start space-y-4">
                <Avatar class="h-24 w-24 rounded-lg">
                  <AvatarImage
                    class="rounded-lg object-cover"
                    :src="profilePic || ''"
                    alt="Calendar Preview"
                  />
                  <AvatarFallback class="rounded-lg text-lg">
                    {{ initials }}
                  </AvatarFallback>
                </Avatar>

                <input
                  type="file"
                  accept="image/*"
                  class="block cursor-pointer rounded-md border border-input bg-background px-3 py-1.5 text-sm shadow-sm file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  @change="handleFileChange"
                />
              </div>
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <!-- Calendar Name -->
        <FormField v-slot="{ componentField }" name="name">
          <FormItem>
            <FormLabel>Calendar Name *</FormLabel>
            <FormControl>
              <Input
                placeholder="Enter calendar name..."
                v-bind="componentField"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <!-- Description -->
        <FormField v-slot="{ componentField }" name="description">
          <FormItem>
            <FormLabel>Description</FormLabel>
            <FormControl>
              <Textarea
                placeholder="Optional description for your calendar..."
                rows="3"
                v-bind="componentField"
              />
            </FormControl>
            <div class="flex justify-end">
              <p class="text-sm text-muted-foreground">
                {{ (values.description || "").length }}/500
              </p>
            </div>
            <FormMessage />
          </FormItem>
        </FormField>

        <!-- Tags -->
        <div class="space-y-2">
          <Label for="calendar-tags">Tags</Label>
          <div class="flex gap-2">
            <Input
              id="calendar-tags"
              v-model="newTag"
              placeholder="Add a tag..."
              class="flex-1"
              @keydown="handleTagKeydown"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              :disabled="!newTag.trim() || tags.length >= 10"
              @click="addTag"
            >
              <Plus class="h-4 w-4" />
            </Button>
          </div>

          <div v-if="tags.length > 0" class="flex flex-wrap gap-2 mt-2">
            <Badge
              v-for="(tag, index) in tags"
              :key="index"
              variant="secondary"
              class="flex items-center gap-1"
            >
              {{ tag }}
              <button
                type="button"
                class="ml-1 hover:bg-destructive/20 rounded-full p-0.5"
                @click="removeTag(index)"
              >
                <X class="h-3 w-3" />
              </button>
            </Badge>
          </div>

          <p class="text-sm text-muted-foreground">{{ tags.length }}/10 tags</p>
        </div>

        <!-- Public Calendar Toggle -->
        <FormField v-slot="{ value, handleChange }" name="isPublic">
          <FormItem>
            <div class="flex items-center justify-between">
              <div class="space-y-0.5">
                <FormLabel>Public Calendar</FormLabel>
                <p class="text-sm text-muted-foreground">
                  Make this calendar visible to other organization members
                </p>
              </div>
              <FormControl>
                <Switch :checked="value" @update:checked="handleChange" />
              </FormControl>
            </div>
            <FormMessage />
          </FormItem>
        </FormField>
      </form>

      <DialogFooter>
        <DialogClose as-child>
          <Button type="button" variant="outline" :disabled="isSubmitting">
            Cancel
          </Button>
        </DialogClose>
        <Button
          type="submit"
          :disabled="isSubmitting || !values.name?.trim()"
          @click="onSubmit"
        >
          <Loader2 v-if="isSubmitting" class="mr-2 h-4 w-4 animate-spin" />
          {{ isSubmitting ? "Creating..." : "Create Calendar" }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
