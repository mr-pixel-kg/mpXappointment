<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { toast } from "vue-sonner";
import * as z from "zod";
import { toTypedSchema } from "@vee-validate/zod";
import { useForm } from "vee-validate";

import { useAuthStore } from "@/stores/auth.store";
import { LoginPayload } from "@/services/auth.service";
import {
  FormField,
  FormItem,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import {
  PinInput,
  PinInputGroup,
  PinInputSeparator,
  PinInputSlot,
} from "@/components/ui/pin-input";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface Props {
  email: string;
  password: string;
}
interface Emits {
  (e: "success"): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();
const authStore = useAuthStore();
const isSubmitting = ref(false);
const pinValue = ref(["", "", "", "", "", ""]);

const formSchema = toTypedSchema(
  z.object({
    pin: z.string(),
  }),
);

const { handleSubmit, setFieldValue, resetForm } = useForm({
  validationSchema: formSchema,
  initialValues: { pin: "" },
  validateOnMount: false,
});

const pinString = computed(() => pinValue.value.join(""));

function handlePinChange(newPin: string[]) {
  pinValue.value = newPin;
  setFieldValue("pin", newPin.join(""));
}

const onSubmit = handleSubmit(async ({ pin }) => {
  if (!pin || pin.length !== 6) {
    toast.error("Please enter a complete 6-digit OTP.");
    return;
  }

  isSubmitting.value = true;

  try {
    const loginPayload: LoginPayload = {
      email: props.email,
      password: props.password,
      otp: pin,
    };

    await authStore.login(loginPayload);
    toast.success("Successfully signed in!");
    emit("success");
  } catch (error: any) {
    resetForm();
    pinValue.value = ["", "", "", "", "", ""];
    const errorMessage = Array.isArray(error?.response?.data?.message)
      ? error.response.data.message[0]
      : error?.response?.data?.message || "OTP verification failed.";
    toast.error(errorMessage);
  } finally {
    isSubmitting.value = false;
  }
});

watch(pinString, async (newPin) => {
  if (newPin.length === 6 && !isSubmitting.value) {
    await onSubmit();
  }
});
</script>

<template>
  <div class="w-full h-screen flex items-center justify-center px-4">
    <Card class="w-full max-w-sm">
      <CardHeader>
        <CardTitle class="text-2xl">Enter Your OTP</CardTitle>
        <CardDescription>
          Check your Authentication App or similar and provide your code
        </CardDescription>
      </CardHeader>

      <form @submit.prevent="onSubmit">
        <CardContent class="grid gap-4 pb-6">
          <FormField
            v-slot="{ errorMessage }"
            class="justify-center"
            name="pin"
          >
            <FormItem class="justify-center">
              <FormControl>
                <PinInput
                  v-model="pinValue"
                  :max-length="6"
                  type="number"
                  class="w-full"
                  @update:model-value="handlePinChange"
                >
                  <PinInputGroup>
                    <PinInputSlot :index="0" />
                    <PinInputSlot :index="1" />
                    <PinInputSlot :index="2" />
                  </PinInputGroup>
                  <PinInputSeparator />
                  <PinInputGroup>
                    <PinInputSlot :index="3" />
                    <PinInputSlot :index="4" />
                    <PinInputSlot :index="5" />
                  </PinInputGroup>
                </PinInput>
              </FormControl>
              <FormMessage>{{ errorMessage }}</FormMessage>
            </FormItem>
          </FormField>
        </CardContent>
        <CardFooter>
          <Button
            :disabled="isSubmitting || pinString.length !== 6"
            type="submit"
            class="w-full"
          >
            {{ isSubmitting ? "Verifying..." : "Submit" }}
          </Button>
        </CardFooter>
      </form>
    </Card>
  </div>
</template>
