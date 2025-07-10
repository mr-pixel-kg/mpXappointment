<script setup lang="ts">
import { useRouter } from "vue-router";
import { useForm } from "vee-validate";
import { toTypedSchema } from "@vee-validate/zod";
import * as z from "zod";
import { toast } from "vue-sonner";
import { ref } from "vue";

import OtpForm from "./OtpForm.vue";

import { useAuthStore } from "@/stores/auth.store";
import { SignInPayload } from "@/services/auth.service.ts";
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
const authStore = useAuthStore();
const requiresTwoFactor = ref(false);
const userCredentials = ref({ email: "", password: "" });

const formSchema = toTypedSchema(
  z.object({
    email: z.string().nonempty("Email is required"),
    password: z.string().nonempty("Password is required"),
  }),
);

const form = useForm({ validationSchema: formSchema });
const { handleSubmit, isSubmitting } = form;

const onSubmit = handleSubmit(
  async (values) => {
    try {
      const loginPayload: SignInPayload = {
        email: values.email,
        password: values.password,
      };

      const result = await authStore.login(loginPayload);

      if ("requiresTwoFactor" in result && result.requiresTwoFactor) {
        userCredentials.value = {
          email: values.email,
          password: values.password,
        };
        requiresTwoFactor.value = true;
        toast("Two-factor authentication required. Please enter your OTP.");
        return;
      }

      toast.success("Successfully signed in!");
      await router.push({ name: "Dashboard" });
    } catch (error: any) {
      const errorMessage = Array.isArray(error?.response?.data?.message)
        ? error?.response?.data?.message[0]
        : error?.response?.data?.message || "Login failed.";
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

const handleOtpSuccess = async () => {
  await router.push({ name: "Dashboard" });
};
</script>

<template>
  <div class="w-full h-screen flex items-center justify-center px-4">
    <Card v-if="!requiresTwoFactor" class="w-full max-w-sm">
      <CardHeader>
        <CardTitle class="text-2xl">Login</CardTitle>
        <CardDescription>
          Enter your email and password to access your account.
        </CardDescription>
      </CardHeader>

      <form @submit="onSubmit">
        <CardContent class="grid gap-4 pb-6">
          <FormField v-slot="{ componentField }" name="email">
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input
                  type="text"
                  autocomplete="email"
                  v-bind="componentField"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ componentField }" name="password">
            <FormItem>
              <FormLabel>Password</FormLabel>
              <FormControl>
                <Input
                  type="password"
                  autocomplete="current-password"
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
              {{ isSubmitting ? "Signing in..." : "Login" }}
            </Button>

            <div class="text-center mt-4">
              <p class="text-sm text-gray-600">
                Don't have an account?
                <router-link
                  class="text-primary cursor-pointer hover:underline"
                  to="/register"
                >
                  Sign up
                </router-link>
              </p>
            </div>
          </div>
        </CardFooter>
      </form>
    </Card>

    <OtpForm
      v-else
      :email="userCredentials.email"
      :password="userCredentials.password"
      @success="handleOtpSuccess"
    />
  </div>
</template>
