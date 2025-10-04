<script setup lang="ts">
import { useRouter, useRoute } from "vue-router";
import { useForm } from "vee-validate";
import { toTypedSchema } from "@vee-validate/zod";
import * as z from "zod";
import { toast } from "vue-sonner";
import { onMounted } from "vue";

import AuthService from "@/services/auth.service.ts";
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

const router = useRouter();
const route = useRoute();

const formSchema = toTypedSchema(
  z
    .object({
      token: z.string().min(1, "Reset token is required"),
      password: z.string().min(8, "Password must be at least 8 characters"),
      passwordConfirm: z.string(),
    })
    .refine((data) => data.password === data.passwordConfirm, {
      path: ["passwordConfirm"],
      message: "Passwords do not match",
    }),
);

const form = useForm({ validationSchema: formSchema });
const { handleSubmit, isSubmitting, setFieldValue } = form;

onMounted(() => {
  const urlToken = route.query.token as string;
  if (urlToken) {
    setFieldValue("token", urlToken);
  } else {
    toast.error("Invalid reset link. Please request a new password reset.");
    router.push({ name: "RequestPasswordReset" });
  }
});

const onSubmit = handleSubmit(
  async (values) => {
    try {
      const response = await AuthService.resetPassword({
        token: values.token,
        password: values.password,
      });

      toast.success(response.message || "Password reset successfully!");
      await router.push({ name: "Login" });
    } catch (error: any) {
      const errorMessage = Array.isArray(error?.response?.data?.message)
        ? error?.response?.data?.message[0]
        : error?.response?.data?.message || "Password reset failed.";
      toast.error(errorMessage);
    }
  },
  (errors) => {
    const firstErrorMessage = Object.values(errors)[0]?.message;
    if (firstErrorMessage) {
      toast.error(firstErrorMessage);
    } else {
      toast.error("Please fix the highlighted errors before submitting.");
    }
  },
);
</script>

<template>
  <div class="w-full h-screen flex items-center justify-center px-4">
    <Card class="w-full max-w-sm">
      <CardHeader>
        <CardTitle class="text-2xl">Set New Password</CardTitle>
        <CardDescription>
          Enter your new password to complete the reset process.
        </CardDescription>
      </CardHeader>

      <form @submit="onSubmit">
        <CardContent class="grid gap-4 pb-6">
          <FormField v-slot="{ componentField }" name="token">
            <FormItem>
              <FormLabel>Reset Token</FormLabel>
              <FormControl>
                <Input
                  type="password"
                  placeholder="Reset token"
                  v-bind="componentField"
                  readonly
                  class="bg-gray-50"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ componentField }" name="password">
            <FormItem>
              <FormLabel>New Password</FormLabel>
              <FormControl>
                <Input
                  type="password"
                  placeholder="Enter new password"
                  autocomplete="new-password"
                  v-bind="componentField"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ componentField }" name="passwordConfirm">
            <FormItem>
              <FormLabel>Confirm New Password</FormLabel>
              <FormControl>
                <Input
                  type="password"
                  placeholder="Confirm new password"
                  autocomplete="new-password"
                  v-bind="componentField"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
        </CardContent>

        <CardFooter>
          <div class="w-full">
            <Button type="submit" class="w-full" :disabled="isSubmitting">
              {{ isSubmitting ? "Resetting..." : "Reset Password" }}
            </Button>

            <div class="text-center mt-4">
              <p class="text-sm text-gray-600">
                Remember your password?
                <router-link
                  class="text-primary cursor-pointer hover:underline"
                  to="/login"
                >
                  Sign in
                </router-link>
              </p>
            </div>
          </div>
        </CardFooter>
      </form>
    </Card>
  </div>
</template>
