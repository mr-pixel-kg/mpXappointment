<script setup lang="ts">
import { ref, watch } from "vue";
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
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import UserService from "@/services/user.service.ts";
import { useAuthStore } from "@/stores/auth.store.ts";

const authStore = useAuthStore();

const profilePic = ref(authStore?.user?.profilePicture?.url || "");
const selectedFile = ref<File | null>(null);

const placeholders = ref({
  firstName: authStore?.user?.firstName || "",
  lastName: authStore?.user?.lastName || "",
  email: authStore?.user?.email || "",
});

watch(
  () => authStore.user,
  (newUser) => {
    if (newUser) {
      profilePic.value = newUser.profilePicture?.url || "";
      placeholders.value = {
        firstName: newUser.firstName || "",
        lastName: newUser.lastName || "",
        email: newUser.email || "",
      };
    }
  },
  { immediate: true, deep: true },
);

const formSchema = toTypedSchema(
  z
    .object({
      firstName: z.string().optional(),
      lastName: z.string().optional(),
      email: z.string().email("Invalid email").optional().or(z.literal("")),
      password: z
        .string()
        .min(8, "Password must be at least 8 characters")
        .regex(/[A-Z]/, "Password must contain an uppercase letter")
        .regex(/[0-9]/, "Password must contain a number")
        .optional()
        .or(z.literal("")),
      confirmPassword: z.string().optional().or(z.literal("")),
    })
    .superRefine((data, ctx) => {
      const hasPassword = !!data.password && data.password.trim() !== "";

      if (hasPassword && data.password !== data.confirmPassword) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Passwords do not match",
          path: ["confirmPassword"],
        });
      }
    }),
);

const form = useForm({ validationSchema: formSchema });
const { handleSubmit, isSubmitting, resetForm } = form;

const onSubmit = handleSubmit(async (values) => {
  try {
    const payload = Object.fromEntries(
      Object.entries(values).filter(
        ([key, v]) => key !== "confirmPassword" && v !== "",
      ),
    );

    const promises = [];

    if (
      payload.firstName ||
      payload.lastName ||
      payload.email ||
      payload.password
    ) {
      promises.push(UserService.updateMe(payload));
    }

    if (selectedFile.value) {
      promises.push(UserService.updateProfilePicture(selectedFile.value));
    }

    await Promise.all(promises);
    await authStore.hydrate();
    resetForm();
    selectedFile.value = null;
    toast.success("Profile updated successfully!");
  } catch (error) {
    toast.error("Failed to update profile.");
    console.error(error);
  }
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
</script>

<template>
  <div class="w-full max-w-2xl mx-auto p-4">
    <Card>
      <CardHeader>
        <CardTitle class="text-2xl">Update Profile</CardTitle>
        <CardDescription>
          Change your personal information below. Your picture will only be
          saved when you click "Update Profile".
        </CardDescription>
      </CardHeader>

      <form @submit="onSubmit">
        <CardContent class="grid gap-6">
          <div class="flex flex-col items-center gap-2">
            <label for="pfp-input" class="cursor-pointer group">
              <Avatar
                class="h-40 w-40 border-1 rounded-lg group-hover:opacity-80 transition-all"
              >
                <AvatarImage
                  class="object-cover object-center"
                  :src="profilePic"
                  alt="Profile picture"
                />
                <AvatarFallback class="rounded-lg text-4xl">
                  {{
                    placeholders.firstName.charAt(0).toUpperCase() +
                    placeholders.lastName.charAt(0).toUpperCase()
                  }}
                </AvatarFallback>
              </Avatar>
              <span class="text-xs text-gray-500 mt-1 group-hover:underline">
                Click to select a new profile picture
              </span>
              <input
                id="pfp-input"
                type="file"
                accept="image/*"
                class="hidden"
                @change="handleFileChange"
              />
            </label>
          </div>

          <div class="flex flex-row w-full gap-4">
            <FormField v-slot="{ componentField }" name="firstName">
              <FormItem class="w-1/2">
                <FormLabel>First Name</FormLabel>
                <FormControl>
                  <Input
                    type="text"
                    v-bind="componentField"
                    :placeholder="placeholders.firstName"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            </FormField>

            <FormField v-slot="{ componentField }" name="lastName">
              <FormItem class="w-1/2">
                <FormLabel>Last Name</FormLabel>
                <FormControl>
                  <Input
                    type="text"
                    v-bind="componentField"
                    :placeholder="placeholders.lastName"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            </FormField>
          </div>

          <FormField v-slot="{ componentField }" name="email">
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  autocomplete="email"
                  v-bind="componentField"
                  :placeholder="placeholders.email"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <div class="flex flex-row w-full items-start gap-4">
            <FormField v-slot="{ componentField }" name="password">
              <FormItem class="w-1/2">
                <FormLabel>New Password</FormLabel>
                <FormControl>
                  <Input
                    type="password"
                    autocomplete="new-password"
                    v-bind="componentField"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            </FormField>

            <FormField v-slot="{ componentField }" name="confirmPassword">
              <FormItem class="w-1/2">
                <FormLabel>Repeat Password</FormLabel>
                <FormControl>
                  <Input
                    type="password"
                    autocomplete="new-password"
                    v-bind="componentField"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            </FormField>
          </div>
        </CardContent>

        <CardFooter>
          <Button type="submit" class="w-full mt-10" :disabled="isSubmitting">
            {{ isSubmitting ? "Updating..." : "Update Profile" }}
          </Button>
        </CardFooter>
      </form>
    </Card>
  </div>
</template>
