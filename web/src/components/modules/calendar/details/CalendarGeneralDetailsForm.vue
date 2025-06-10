<script setup lang="ts">
import { ref, watch, onMounted, computed } from "vue";
import { useRoute } from "vue-router";
import { useForm } from "vee-validate";
import { toTypedSchema } from "@vee-validate/zod";
import * as z from "zod";
import { toast } from "vue-sonner";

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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { CalendarService } from "@/services";
import router from "@/routers";
import {
  TagsInput,
  TagsInputInput,
  TagsInputItem,
  TagsInputItemDelete,
  TagsInputItemText,
} from "@/components/ui/tags-input";

const route = useRoute();

const calendarId = ref(route.params.calendarId as string);
const profilePic = ref<string | null>(null);

const formSchema = toTypedSchema(
  z.object({
    name: z
      .string()
      .min(3, "Calendar name must be at least 3 characters")
      .max(100, "Calendar name must be less than 100 characters"),
    description: z
      .string()
      .max(500, "Description must be less than 500 characters")
      .optional()
      .or(z.literal("")),
    isPublic: z.boolean(),
    tags: z.array(z.string()).max(10, "Maximum 10 tags allowed"),
  }),
);

const { handleSubmit, setValues, values, isSubmitting } = useForm({
  validationSchema: formSchema,
  initialValues: {
    name: "",
    description: "",
    isPublic: false,
    tags: [],
  },
});

const selectedFile = ref<File | null>(null);

const initials = computed(() => {
  if (!values.name) return "CA";
  return values.name
    .split(" ")
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase()
    .slice(0, 2);
});

async function fetchCalendar(id: string) {
  try {
    const calendar = await CalendarService.fetchCalendarById(
      route.params.orgId as string,
      id,
    );

    profilePic.value = calendar.pfp?.url ?? null;

    setValues({
      name: calendar.name ?? "",
      description: calendar.description ?? "",
      isPublic: calendar.isPublic ?? false,
      tags: calendar.tags ?? [],
    });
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
}
const onSubmit = handleSubmit(async (formValues) => {
  try {
    const payload = {
      name: formValues.name.trim(),
      description: formValues.description?.trim() || undefined,
      isPublic: formValues.isPublic,
      tags: formValues.tags,
    };

    await CalendarService.updateCalendar(
      route.params.orgId as string,
      calendarId.value,
      payload,
    );

    if (selectedFile.value) {
      await CalendarService.updateCalendarProfilePicture(
        route.params.orgId as string,
        calendarId.value,
        selectedFile.value,
      );
    }

    toast.success("Calendar updated successfully!");
    router.go(0);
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
            <!-- Profile Picture Upload -->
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

            <!-- Calendar Name -->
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

            <!-- Description -->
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

            <!-- Public Calendar Toggle -->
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

            <FormField v-slot="{ componentField }" name="tags">
              <FormItem>
                <FormLabel>Tags</FormLabel>
                <FormControl>
                  <TagsInput
                    :model-value="componentField.modelValue"
                    @update:model-value="componentField['onUpdate:modelValue']"
                  >
                    <TagsInputItem
                      v-for="item in componentField.modelValue"
                      :key="item"
                      :value="item"
                    >
                      <TagsInputItemText />
                      <TagsInputItemDelete />
                    </TagsInputItem>
                    <TagsInputInput placeholder="Add a tag..." />
                  </TagsInput>
                </FormControl>
                <FormDescription>
                  You can add up to 10 tags to categorize your calendar.
                </FormDescription>
                <FormMessage />
              </FormItem>
            </FormField>
          </CardContent>

          <CardFooter class="mt-auto">
            <Button
              type="submit"
              class="w-full"
              :disabled="isSubmitting || !values.name?.trim()"
            >
              {{ isSubmitting ? "Saving..." : "Save Settings" }}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  </div>
</template>
