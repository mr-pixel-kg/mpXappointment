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
import { UserService } from "@/services";
import { useAuthStore } from "@/stores/auth.store.ts";

const authStore = useAuthStore();

const profilePic = ref(authStore?.user?.pfp?.url || "");
const placeholders = ref({
  firstName: authStore?.user?.firstName || "",
  lastName: authStore?.user?.lastName || "",
  email: authStore?.user?.email || "",
});

watch(
  () => authStore.user,
  (newUser) => {
    if (newUser) {
      profilePic.value = newUser.pfp?.url || "";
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
      Object.entries(values).filter(([_, v]) => v !== ""),
    );

    const updatedUser = await UserService.updateMe({
      firstName: payload.firstName,
      lastName: payload.lastName,
      password: payload.password,
      email: payload.email,
    });
    await authStore.hydrate();
    resetForm();
    toast.success("Profile updated successfully!");
    console.log(updatedUser);
  } catch (error) {
    toast.error("Failed to update profile.");
    console.error(error);
  }
});

async function handleFileChange(event: Event) {
  const file = (event.target as HTMLInputElement)?.files?.[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = () => {
      profilePic.value = reader.result as string;
    };
    reader.readAsDataURL(file);

    try {
      await UserService.updateProfilePicture(file);
      await authStore.hydrate();
      toast.success("Profile picture updated!");
    } catch (error) {
      toast.error("Failed to upload profile picture.");
      console.error(error);
    }
  }
}
</script>

<template>
  <div class="w-full max-w-2xl mx-auto p-4">
    <Card>
      <CardHeader>
        <CardTitle class="text-2xl">Update Profile</CardTitle>
        <CardDescription
          >Change your personal information below.</CardDescription
        >
      </CardHeader>

      <form @submit="onSubmit">
        <CardContent class="grid gap-6">
          <div class="flex flex-col items-center gap-2">
            <label for="pfp-input" class="cursor-pointer">
              <Avatar class="h-40 w-40 border-1 rounded-lg">
                <AvatarImage
                  class="object-cover object-center"
                  :src="profilePic"
                  alt="Profile picture"
                />
                <AvatarFallback class="rounded-lg text-4xl">{{
                  placeholders.firstName.charAt(0).toUpperCase() +
                  placeholders.lastName.charAt(0).toUpperCase()
                }}</AvatarFallback>
              </Avatar>
              <span class="text-xs text-gray-500 mt-1 group-hover:underline">
                Click to change profile picture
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
