<script setup lang="ts">
import { ref, watch, onMounted, computed } from "vue";
import { useRoute } from "vue-router";
import { useForm } from "vee-validate";
import { toTypedSchema } from "@vee-validate/zod";
import * as z from "zod";
import { toast } from "vue-sonner";
import slugify from "slugify";
import { WandSparkles } from "lucide-vue-next";

import { useAuthStore } from "@/stores/auth.store";
import { ContributorRole } from "@/services/contributor.service";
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
import CalendarService, { Calendar } from "@/services/calendar.service.ts";
import CalendarTagInput from "@/components/common/CalendarTagInput.vue";
const route = useRoute();
const authStore = useAuthStore();
const calendarId = ref(route.params.calendarId as string);
const profilePic = ref<string | null>(null);
const selectedFile = ref<File | null>(null);
const isCalendarReady = ref(false);
const hasImageChanged = ref(false);
const calendar = ref<Calendar | null>(null);

const formSchema = toTypedSchema(
  z.object({
    name: z
      .string()
      .min(3, "Calendar name must be at least 3 characters")
      .max(100, "Calendar name must be less than 100 characters"),
    slug: z.string(),
    description: z
      .string()
      .max(500, "Description must be less than 500 characters")
      .optional()
      .or(z.literal("")),
    isPublic: z.boolean(),
    confirmationRequired: z.boolean(),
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
      isPublic: false,
      confirmationRequired: false,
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

const currentUserRole = computed(() => {
  if (!calendar.value || !authStore.user) return null;
  const contributor = calendar.value.contributors?.find(
    (c) => c.membership?.user?.id === authStore.user?.id,
  );
  return contributor?.role ?? null;
});

const canEditCalendar = computed(() => {
  const role = currentUserRole.value;
  return role === ContributorRole.CREATOR || role === ContributorRole.MANAGER;
});

async function fetchCalendar(id: string) {
  try {
    calendar.value = await CalendarService.getById(
      route.params.orgId as string,
      id,
    );

    profilePic.value = calendar.value.icon?.url ?? null;

    const formValues = {
      name: calendar.value.name || "",
      slug: calendar.value.slug || "",
      description: calendar.value.description || "",
      isPublic: calendar.value.isPublic || false,
      confirmationRequired: calendar.value.confirmationRequired || false,
      isActive: calendar.value.isActive || false,
      tags: calendar.value.tags || [],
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
      isPublic: formValues.isPublic,
      confirmationRequired: formValues.confirmationRequired,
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
                  :disabled="!canEditCalendar"
                  class="block cursor-pointer rounded-md border border-input bg-background px-3 py-1.5 text-sm file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50 disabled:cursor-not-allowed"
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
                    :disabled="!canEditCalendar"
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
                      :disabled="!canEditCalendar"
                      v-bind="componentField"
                    />
                    <Button
                      type="button"
                      :disabled="!canEditCalendar"
                      @click="generateSlug"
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
                    :disabled="!canEditCalendar"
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
                      :disabled="!canEditCalendar"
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
                      When disabled form can not be used
                    </p>
                  </div>
                  <FormControl>
                    <Switch
                      :model-value="value"
                      :disabled="!canEditCalendar"
                      @update:model-value="handleChange"
                    />
                  </FormControl>
                </div>
                <FormMessage />
              </FormItem>
            </FormField>

            <FormField
              v-slot="{ value, handleChange }"
              name="confirmationRequired"
            >
              <FormItem>
                <div
                  class="flex items-center justify-between rounded-md border p-4"
                >
                  <div class="space-y-0.5">
                    <FormLabel class="cursor-pointer"
                      >Require Confirmation</FormLabel
                    >
                    <p class="text-sm text-muted-foreground">
                      Requires confirmation on booking and needs to verify via
                      mail
                    </p>
                  </div>
                  <FormControl>
                    <Switch
                      :model-value="value"
                      :disabled="!canEditCalendar"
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
                    :disabled="!canEditCalendar"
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
              :disabled="
                !canEditCalendar ||
                isSubmitting ||
                !values.name?.trim() ||
                !isDirty
              "
            >
              {{ isSubmitting ? "Saving..." : "Save Settings" }}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  </div>
</template>
