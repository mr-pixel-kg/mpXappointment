<script setup lang="ts">
import { ref, watch, onMounted, computed } from "vue";
import { useRoute } from "vue-router";
import { useForm } from "vee-validate";
import { toTypedSchema } from "@vee-validate/zod";
import * as z from "zod";
import { toast } from "vue-sonner";
import slugify from "slugify";
import { WandSparkles } from "lucide-vue-next";
import draggable from "vuedraggable";
import { GripVertical } from "lucide-vue-next";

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
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import CalendarService from "@/services/calendar.service.ts";
import CalendarTagInput from "@/components/common/CalendarTagInput.vue";
const route = useRoute();
const calendarId = ref(route.params.calendarId as string);
const profilePic = ref<string | null>(null);
const selectedFile = ref<File | null>(null);
const isCalendarReady = ref(false);
const hasImageChanged = ref(false);

const formSchema = toTypedSchema(
  z.object({
    name: z
      .string()
      .min(3, "Calendar name must be at least 3 characters")
      .max(100, "Calendar name must be less than 100 characters"),
    slug: z.string(),
    durations: z.array(z.number().default(0)),
    description: z
      .string()
      .max(500, "Description must be less than 500 characters")
      .optional()
      .or(z.literal("")),
    isPublic: z.boolean(),
    isActive: z.boolean(),
    tags: z.array(z.string()).max(10, "Maximum 10 tags allowed"),
  }),
);

const { handleSubmit, resetForm, values, isSubmitting, meta, setValues } =
  useForm({
    validationSchema: formSchema,
    initialValues: {
      name: "",
      slug: "",
      description: "",
      durations: [],
      isPublic: false,
      isActive: false,
      tags: [],
    },
  });

function generateSlug() {
  if (values.name) {
    setValues({ slug: slugify(values.name, { lower: true, strict: true }) });
  }
}

const initials = computed(() => {
  if (!values.name) return "CA";
  return values.name
    .split(" ")
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase()
    .slice(0, 2);
});
const durations = computed({
  get() {
    return values.durations || [];
  },
  set(newList) {
    setValues({ durations: newList });
  },
});

watch(
  () => values.slug,
  (newSlug) => {
    if (
      newSlug &&
      newSlug !== slugify(newSlug, { lower: true, strict: true })
    ) {
      setValues({ slug: slugify(newSlug, { lower: true, strict: true }) });
    }
  },
);

const isDirty = computed(() => {
  return meta.value.dirty || hasImageChanged.value;
});

async function fetchCalendar(id: string) {
  try {
    const calendar = await CalendarService.getById(
      route.params.orgId as string,
      id,
    );

    profilePic.value = calendar.icon?.url ?? null;

    const formValues = {
      name: calendar.name || "",
      slug: calendar.slug || "",
      durations: calendar.durations || [],
      description: calendar.description || "",
      isPublic: calendar.isPublic || false,
      isActive: calendar.isActive || false,
      tags: calendar.tags || [],
    };

    resetForm({
      values: formValues,
    });

    hasImageChanged.value = false;
    selectedFile.value = null;

    isCalendarReady.value = true;
  } catch (error) {
    toast.error("Failed to load calendar.");
    console.error(error);
  }
}

function handleFileChange(event: Event) {
  const files = (event.target as HTMLInputElement).files;
  if (!files || files.length === 0) return;

  selectedFile.value = files[0];
  profilePic.value = URL.createObjectURL(selectedFile.value);
  hasImageChanged.value = true;
}

const onSubmit = handleSubmit(async (formValues) => {
  try {
    const payload = {
      name: formValues.name.trim(),
      slug: formValues.slug.trim(),
      description: formValues.description?.trim() || undefined,
      durations:
        formValues.durations?.filter((d): d is number => d != null && d > 0) ||
        [],
      isPublic: formValues.isPublic,
      isActive: formValues.isActive,
      tags: formValues.tags,
    };

    await CalendarService.update(
      route.params.orgId as string,
      calendarId.value,
      payload,
    );

    if (selectedFile.value) {
      await CalendarService.uploadCalendarIcon(
        route.params.orgId as string,
        calendarId.value,
        selectedFile.value,
      );
    }

    toast.success("Calendar updated successfully!");
    await fetchCalendar(calendarId.value);
  } catch (error) {
    toast.error("Failed to update calendar.");
    console.error(error);
  }
});

onMounted(() => {
  if (calendarId.value) {
    fetchCalendar(calendarId.value);
  }
});

function updateDuration(index: number, newVal: number) {
  const current = [...(values.durations || [])];
  current[index] = newVal;
  setValues({ durations: current });
}

function removeDuration(index: number) {
  const current = [...(values.durations || [])];
  current.splice(index, 1);
  setValues({ durations: current.length > 0 ? current : [] });
}

function addDuration() {
  setValues({ durations: [...(values.durations || []), 0] });
}

watch(
  () => route.params.calendarId,
  (newId, oldId) => {
    if (newId && newId !== oldId) {
      calendarId.value = newId as string;
      fetchCalendar(calendarId.value);
    }
  },
);
</script>
<template>
  <div class="flex w-full flex-col">
    <div class="w-full h-full">
      <Card class="h-full">
        <CardHeader>
          <CardTitle class="text-2xl">Calendar Settings</CardTitle>
          <CardDescription>Update your calendar details here.</CardDescription>
        </CardHeader>

        <form
          class="space-y-6 justify-between h-full flex flex-col"
          @submit.prevent="onSubmit"
        >
          <CardContent class="grid gap-6">
            <div class="flex flex-col items-center gap-4">
              <Avatar class="h-40 w-40 border rounded-lg">
                <AvatarImage
                  class="object-cover object-center rounded-lg"
                  :src="profilePic || ''"
                  alt="Calendar Picture"
                />
                <AvatarFallback class="rounded-lg text-4xl">{{
                  initials
                }}</AvatarFallback>
              </Avatar>

              <div class="flex flex-col items-center gap-2">
                <input
                  id="pic-input"
                  type="file"
                  accept="image/*"
                  class="block cursor-pointer rounded-md border border-input bg-background px-3 py-1.5 text-sm shadow-sm file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  @change="handleFileChange"
                />
                <span class="text-xs text-gray-500">
                  Upload a new calendar picture
                </span>
              </div>
            </div>

            <FormField v-slot="{ componentField }" name="name">
              <FormItem>
                <FormLabel>Calendar Name *</FormLabel>
                <FormControl>
                  <Input
                    type="text"
                    placeholder="Enter calendar name..."
                    v-bind="componentField"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            </FormField>

            <FormField v-slot="{ componentField }" name="slug">
              <FormItem>
                <FormLabel>Calendar Slug *</FormLabel>
                <FormControl>
                  <div class="flex gap-1">
                    <Input
                      type="text"
                      placeholder="Enter calendar slug..."
                      v-bind="componentField"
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
                  <Textarea
                    rows="3"
                    placeholder="Optional description for your calendar..."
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

            <FormField name="durations">
              <FormItem>
                <FormLabel>Available Durations (in minutes)</FormLabel>
                <FormControl>
                  <div class="flex flex-col gap-2">
                    <draggable
                      v-model="durations"
                      handle=".drag-handle"
                      class="gap-2 flex flex-col"
                      item-key="id"
                      animation="200"
                    >
                      <template #item="{ element: duration, index }">
                        <div :key="index" class="flex gap-2 items-center">
                          <span
                            class="drag-handle cursor-move px-2 select-none"
                            title="Drag to reorder"
                            ><GripVertical
                          /></span>
                          <Input
                            type="number"
                            min="1"
                            max="1440"
                            step="1"
                            class="flex-1"
                            :model-value="duration"
                            placeholder="Duration in minutes"
                            @update:model-value="
                              (val) => updateDuration(index, Number(val))
                            "
                          />
                          <Button
                            type="button"
                            size="icon"
                            variant="destructive"
                            :disabled="durations.length <= 1"
                            aria-label="Remove duration"
                            @click="removeDuration(index)"
                          >
                            ✕
                          </Button>
                        </div>
                      </template>
                    </draggable>

                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      @click="addDuration"
                    >
                      + Add Duration
                    </Button>
                  </div>
                </FormControl>
                <div class="text-xs text-muted-foreground">
                  Common durations: 15, 30, 45, 60 minutes
                </div>
                <FormMessage />
              </FormItem>
            </FormField>
            <FormField v-slot="{ value, handleChange }" name="isPublic">
              <FormItem>
                <div
                  class="flex items-center justify-between rounded-md border p-4"
                >
                  <div class="space-y-0.5">
                    <FormLabel class="cursor-pointer"
                      >Public Calendar</FormLabel
                    >
                    <p class="text-sm text-muted-foreground">
                      Make this calendar visible to other organization members
                    </p>
                  </div>
                  <FormControl>
                    <Switch
                      :model-value="value"
                      @update:model-value="handleChange"
                    />
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            </FormField>

            <FormField v-slot="{ value, handleChange }" name="isActive">
              <FormItem>
                <div
                  class="flex items-center justify-between rounded-md border p-4"
                >
                  <div class="space-y-0.5">
                    <FormLabel class="cursor-pointer">Active</FormLabel>
                    <p class="text-sm text-muted-foreground">
                      Publish the calendar to the public to access and use it
                      externally
                    </p>
                  </div>
                  <FormControl>
                    <Switch
                      :model-value="value"
                      @update:model-value="handleChange"
                    />
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            </FormField>

            <FormField v-slot="{ componentField, errorMessage }" name="tags">
              <FormItem>
                <FormLabel>Tags</FormLabel>
                <FormControl>
                  <CalendarTagInput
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
          </CardContent>

          <CardFooter class="mt-auto">
            <Button
              type="submit"
              class="w-full"
              :disabled="isSubmitting || !values.name?.trim() || !isDirty"
            >
              {{ isSubmitting ? "Saving..." : "Save Settings" }}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  </div>
</template>
