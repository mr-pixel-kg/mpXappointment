<script setup lang="ts">
import { ref, reactive, watch } from "vue";
import { X, Plus } from "lucide-vue-next";

import { CalendarService } from "@/services";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";

interface Props {
  open: boolean;
  orgId: string;
}

const props = defineProps<Props>();
const emit = defineEmits<{
  "update:open": [value: boolean];
  "calendar-created": [];
}>();

const loading = ref(false);
const newTag = ref("");

const formData = reactive({
  name: "",
  description: "",
  isPublic: false,
  tags: [] as string[],
});

const errors = reactive({
  name: "",
  description: "",
  tags: "",
});

function validateForm() {
  let isValid = true;

  Object.keys(errors).forEach((key) => {
    errors[key as keyof typeof errors] = "";
  });

  if (!formData.name.trim()) {
    errors.name = "Calendar name is required";
    isValid = false;
  } else if (formData.name.length < 3) {
    errors.name = "Calendar name must be at least 3 characters";
    isValid = false;
  }

  if (formData.description && formData.description.length > 500) {
    errors.description = "Description must be less than 500 characters";
    isValid = false;
  }

  return isValid;
}

function addTag() {
  const tag = newTag.value.trim();
  if (tag && !formData.tags.includes(tag) && formData.tags.length < 10) {
    formData.tags.push(tag);
    newTag.value = "";
  }
}

function removeTag(index: number) {
  formData.tags.splice(index, 1);
}

function resetForm() {
  formData.name = "";
  formData.description = "";
  formData.isPublic = false;
  formData.tags = [];
  newTag.value = "";
  Object.keys(errors).forEach((key) => {
    errors[key as keyof typeof errors] = "";
  });
}

async function handleSubmit() {
  if (!validateForm()) return;

  loading.value = true;
  try {
    await CalendarService.createCalendar(props.orgId, {
      name: formData.name.trim(),
      description: formData.description.trim() || undefined,
      isPublic: formData.isPublic,
      tags: formData.tags,
    });

    emit("calendar-created");
    resetForm();
  } catch (error) {
    console.error("Failed to create calendar:", error);
  } finally {
    loading.value = false;
  }
}

function handleCancel() {
  emit("update:open", false);
  resetForm();
}

function handleTagKeydown(event: KeyboardEvent) {
  if (event.key === "Enter") {
    event.preventDefault();
    addTag();
  }
}

watch(
  () => props.open,
  (newOpen) => {
    if (!newOpen) {
      resetForm();
    }
  },
);
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-[500px]">
      <DialogHeader>
        <DialogTitle>Create New Calendar</DialogTitle>
        <DialogDescription>
          Create a new calendar to organize your events and schedules.
        </DialogDescription>
      </DialogHeader>

      <form class="space-y-6" @submit.prevent="handleSubmit">
        <div class="space-y-2">
          <Label for="calendar-name">Calendar Name *</Label>
          <Input
            id="calendar-name"
            v-model="formData.name"
            placeholder="Enter calendar name..."
            :class="{ 'border-red-500': errors.name }"
            required
          />
          <p v-if="errors.name" class="text-sm text-red-500">
            {{ errors.name }}
          </p>
        </div>

        <div class="space-y-2">
          <Label for="calendar-description">Description</Label>
          <Textarea
            id="calendar-description"
            v-model="formData.description"
            placeholder="Optional description for your calendar..."
            :class="{ 'border-red-500': errors.description }"
            rows="3"
          />
          <div class="flex justify-between items-center">
            <p v-if="errors.description" class="text-sm text-red-500">
              {{ errors.description }}
            </p>
            <p class="text-sm text-muted-foreground ml-auto">
              {{ formData.description.length }}/500
            </p>
          </div>
        </div>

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
              :disabled="!newTag.trim() || formData.tags.length >= 10"
              @click="addTag"
            >
              <Plus class="h-4 w-4" />
            </Button>
          </div>

          <div
            v-if="formData.tags.length > 0"
            class="flex flex-wrap gap-2 mt-2"
          >
            <Badge
              v-for="(tag, index) in formData.tags"
              :key="index"
              variant="secondary"
              class="flex items-center gap-1"
            >
              {{ tag }}
              <button
                type="button"
                class="ml-1 hover:bg-red-100 rounded-full p-0.5"
                @click="removeTag(index)"
              >
                <X class="h-3 w-3" />
              </button>
            </Badge>
          </div>

          <p class="text-sm text-muted-foreground">
            {{ formData.tags.length }}/10 tags
          </p>
        </div>

        <div class="flex items-center justify-between">
          <div class="space-y-0.5">
            <Label for="calendar-public">Public Calendar</Label>
            <p class="text-sm text-muted-foreground">
              Make this calendar visible to other organization members
            </p>
          </div>
          <Switch id="calendar-public" v-model:checked="formData.isPublic" />
        </div>
      </form>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          :disabled="loading"
          @click="handleCancel"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          :disabled="loading || !formData.name.trim()"
          @click="handleSubmit"
        >
          {{ loading ? "Creating..." : "Create Calendar" }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
