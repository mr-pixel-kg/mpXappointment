<script setup lang="ts">
import { useForm, useField } from "vee-validate";
import * as z from "zod";
import { toTypedSchema } from "@vee-validate/zod";
import { toast } from "vue-sonner";
import { ref } from "vue";
import { Check } from "lucide-vue-next";

import { Button } from "@/components/ui/button";
import {
  FormControl,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import UserService from "@/services/user.service";
import {
  PinInput,
  PinInputGroup,
  PinInputSeparator,
  PinInputSlot,
} from "@/components/ui/pin-input";
import { useAuthStore } from "@/stores/auth.store.ts";
const auth = useAuthStore();
const success = ref(false);

const formSchema = toTypedSchema(
  z.object({
    otp: z.array(z.string()),
  }),
);

const { handleSubmit, isSubmitting, setErrors } = useForm({
  validationSchema: formSchema,
});

const { value: otp, errorMessage } = useField<string[]>("otp");

const onSubmit = handleSubmit(async (values) => {
  const joinedOTP = values.otp.join("");
  try {
    await UserService.enable2FA(joinedOTP);
    toast.success("2FA enabled successfully!");
    await auth.hydrate();
    success.value = true;
  } catch (err: any) {
    const message =
      err?.response?.data?.message || "Invalid otp. Please try again.";
    setErrors({ otp: message });
    toast.error(message);
  }
});
</script>

<template>
  <div class="flex justify-center">
    <form class="space-y-4" @submit.prevent="onSubmit">
      <FormItem>
        <FormLabel class="text-center block">Verification Code</FormLabel>
        <FormControl>
          <PinInput
            v-model="otp"
            :length="6"
            type="text"
            :disabled="isSubmitting || success"
            @complete="() => onSubmit()"
          >
            <PinInputGroup>
              <PinInputSlot :index="0" />
              <PinInputSlot :index="1" />
              <PinInputSlot :index="2" />
              <PinInputSeparator />
              <PinInputSlot :index="3" />
              <PinInputSlot :index="4" />
              <PinInputSlot :index="5" />
            </PinInputGroup>
          </PinInput>
        </FormControl>
        <FormMessage>{{ errorMessage }}</FormMessage>
      </FormItem>

      <div class="flex">
        <Button
          type="submit"
          class="flex-1"
          :disabled="isSubmitting || success || otp?.length !== 6"
        >
          <template v-if="isSubmitting">
            <div
              class="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"
            />
            Verifying...
          </template>
          <template v-else>
            <Check class="h-4 w-4 mr-2" />
            Enable 2FA
          </template>
        </Button>
      </div>
    </form>
  </div>
</template>
