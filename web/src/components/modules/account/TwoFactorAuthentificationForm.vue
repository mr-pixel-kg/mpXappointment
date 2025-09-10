<script setup lang="ts">
import { ref } from "vue";
import { Shield, ArrowLeft, ArrowRight } from "lucide-vue-next";

import TwoFactorSetup from "./two-factor-setup/TwoFactorSetup.vue";
import TwoFactorVerify from "./two-factor-setup/TwoFactorVerify.vue";

import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

const currentStep = ref(1);

function nextStep() {
  if (currentStep.value < 2) currentStep.value++;
}
function prevStep() {
  if (currentStep.value > 1) currentStep.value--;
}
</script>

<template>
  <div class="w-full max-w-3xl mx-auto p-6">
    <Card class="shadow-lg h-150">
      <CardHeader class="text-center space-y-4">
        <div class="flex items-center justify-center gap-2">
          <Shield class="h-6 w-6 text-green-600" />
          <CardTitle class="text-3xl font-bold"
            >Two-Factor Authentication</CardTitle
          >
        </div>

        <div class="flex items-center justify-center gap-4">
          <div class="flex items-center gap-2">
            <Badge
              :variant="currentStep === 1 ? 'default' : 'secondary'"
              class="h-8 w-8 rounded-full p-0 flex items-center justify-center"
              >1</Badge
            >
            <span class="text-sm font-medium">Setup</span>
          </div>
          <Separator class="w-30!" />
          <div class="flex items-center gap-2">
            <Badge
              :variant="currentStep === 2 ? 'default' : 'secondary'"
              class="h-8 w-8 rounded-full p-0 flex items-center justify-center"
              >2</Badge
            >
            <span class="text-sm font-medium">Verify</span>
          </div>
        </div>
      </CardHeader>

      <CardContent class="space-y-6">
        <TwoFactorSetup v-if="currentStep === 1" />
        <TwoFactorVerify v-else />
      </CardContent>

      <CardFooter class="flex mt-auto justify-between">
        <Button variant="ghost" :disabled="currentStep === 1" @click="prevStep">
          <ArrowLeft class="h-4 w-4 mr-2" /> Back
        </Button>
        <Button v-if="currentStep === 1" variant="outline" @click="nextStep">
          Next <ArrowRight class="h-4 w-4 ml-2" />
        </Button>
      </CardFooter>
    </Card>
  </div>
</template>
