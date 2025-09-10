<script setup lang="ts">
import { useRouter } from "vue-router";
import { useForm } from "vee-validate";
import { toTypedSchema } from "@vee-validate/zod";
import * as z from "zod";
import { toast } from "vue-sonner";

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

const formSchema = toTypedSchema(
  z.object({
    email: z.string().email("Please enter a valid email address"),
  }),
);

const form = useForm({ validationSchema: formSchema });
const { handleSubmit, isSubmitting } = form;

const onSubmit = handleSubmit(
  async (values) => {
    try {
      const response = await AuthService.requestPasswordReset({
        email: values.email,
      });

      toast.success(
        response.message || "Password reset link sent to your email!",
      );

    } catch (error: any) {
      const errorMessage = Array.isArray(error?.response?.data?.message)
        ? error?.response?.data?.message[0]
        : error?.response?.data?.message ||
          "Failed to send password reset email.";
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
        <CardTitle class="text-2xl">Reset Password</CardTitle>
        <CardDescription>
          Enter your email address and we'll send you a link to reset your
          password.
        </CardDescription>
      </CardHeader>

      <form @submit="onSubmit">
        <CardContent class="grid gap-4 pb-6">
          <FormField v-slot="{ componentField }" name="email">
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  placeholder="Enter your email address"
                  autocomplete="email"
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
              {{ isSubmitting ? "Sending..." : "Send Reset Link" }}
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
