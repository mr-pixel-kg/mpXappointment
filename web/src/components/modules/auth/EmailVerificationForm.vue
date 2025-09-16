<script setup lang="ts">
import { useRouter, useRoute } from "vue-router";
import { useForm } from "vee-validate";
import { toTypedSchema } from "@vee-validate/zod";
import * as z from "zod";
import { toast } from "vue-sonner";
import { ref, onMounted } from "vue";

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
const isResending = ref(false);

const formSchema = toTypedSchema(
  z.object({
    token: z.string().min(1, "Verification token is required"),
  }),
);

const form = useForm({ validationSchema: formSchema });
const { handleSubmit, isSubmitting, setFieldValue } = form;

onMounted(async () => {
  const urlToken = route.query.token as string;
  if (urlToken) {
    setFieldValue("token", urlToken);
    await handleSubmit(async () => {
      try {
        const response = await AuthService.verifyEmail({
          token: urlToken,
        });

        toast.success(response.message || "Email verified successfully!");
        await router.push({ name: "Login" });
      } catch (error: any) {
        const errorMessage = Array.isArray(error?.response?.data?.message)
          ? error?.response?.data?.message[0]
          : error?.response?.data?.message || "Email verification failed.";
        toast.error(errorMessage);
      }
    })();
  }
});

const onSubmit = handleSubmit(
  async (values) => {
    try {
      const response = await AuthService.verifyEmail({
        token: values.token,
      });

      toast.success(response.message || "Email verified successfully!");
      await router.push({ name: "Login" });
    } catch (error: any) {
      const errorMessage = Array.isArray(error?.response?.data?.message)
        ? error?.response?.data?.message[0]
        : error?.response?.data?.message || "Email verification failed.";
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

const resendVerification = async () => {
  const email = route.query.email as string;
  if (!email) {
    toast.error(
      "Email address not found. Please go back to registration to create a new account.",
    );
    await router.push({ name: "Register" });
    return;
  }

  try {
    isResending.value = true;
    toast.info("Please register again to receive a new verification email.");
    await router.push({ name: "Register" });
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
  } catch (error: any) {
    toast.error("Failed to resend verification email. Please try again.");
  } finally {
    isResending.value = false;
  }
};
</script>

<template>
  <div class="w-full h-screen flex items-center justify-center px-4">
    <Card class="w-full max-w-sm">
      <CardHeader>
        <CardTitle class="text-2xl">Verify Email</CardTitle>
        <CardDescription>
          Enter the verification token sent to your email address.
        </CardDescription>
      </CardHeader>

      <form @submit="onSubmit">
        <CardContent class="grid gap-4 pb-6">
          <FormField v-slot="{ componentField }" name="token">
            <FormItem>
              <FormLabel>Verification Token</FormLabel>
              <FormControl>
                <Input
                  type="text"
                  placeholder="Enter verification token"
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
              {{ isSubmitting ? "Verifying..." : "Verify Email" }}
            </Button>

            <div class="text-center mt-4 space-y-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                :disabled="isResending"
                class="text-sm text-gray-600 hover:text-primary"
                @click="resendVerification"
              >
                {{ isResending ? "Sending..." : "Resend verification email" }}
              </Button>

              <div>
                <router-link
                  class="text-sm text-gray-600 hover:text-primary cursor-pointer hover:underline"
                  to="/login"
                >
                  Back to login
                </router-link>
              </div>
            </div>
          </div>
        </CardFooter>
      </form>
    </Card>
  </div>
</template>
