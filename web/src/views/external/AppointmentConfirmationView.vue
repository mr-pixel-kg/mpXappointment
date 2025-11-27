<template>
  <div class="container mx-auto p-6 max-w-2xl">
    <!-- Loading State -->
    <div v-if="isLoading" class="text-center py-12">
      <div
        class="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"
      ></div>
      <p class="text-muted-foreground">
        {{ t("external.confirmation.loadingDetails") }}
      </p>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="mb-6">
      <Alert variant="destructive">
        <AlertCircle class="h-4 w-4" />
        <AlertTitle>{{ t("external.common.error") }}</AlertTitle>
        <AlertDescription>{{ error }}</AlertDescription>
      </Alert>
    </div>

    <!-- Success State -->
    <div v-else-if="actionResult" class="space-y-6">
      <Alert variant="default" class="border-green-200 bg-green-50">
        <CheckCircle class="h-4 w-4 text-green-600" />
        <AlertTitle class="text-green-800">{{
          t("external.common.success")
        }}</AlertTitle>
        <AlertDescription class="text-green-700">
          {{ actionResult.message }}
        </AlertDescription>
      </Alert>

      <Card v-if="confirmationStatus?.appointment">
        <CardHeader>
          <CardTitle class="flex items-center gap-2">
            <Calendar class="h-5 w-5" />
            {{ t("external.confirmation.appointmentDetails") }}
          </CardTitle>
        </CardHeader>
        <CardContent class="space-y-4">
          <div>
            <h3 class="font-medium text-lg">
              {{ confirmationStatus.appointment.title }}
            </h3>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p class="text-sm font-medium text-muted-foreground">
                {{ t("external.common.date") }}
              </p>
              <p>{{ formatDate(confirmationStatus.appointment.start) }}</p>
            </div>
            <div>
              <p class="text-sm font-medium text-muted-foreground">
                {{ t("external.common.time") }}
              </p>
              <p>
                {{ formatTime(confirmationStatus.appointment.start) }} -
                {{ formatTime(confirmationStatus.appointment.end) }}
              </p>
            </div>
          </div>

          <div v-if="confirmationStatus.appointment.calendar?.name">
            <p class="text-sm font-medium text-muted-foreground">
              {{ t("external.common.calendar") }}
            </p>
            <p>{{ confirmationStatus.appointment.calendar.name }}</p>
          </div>
        </CardContent>
      </Card>
    </div>

    <!-- Confirmation Required State -->
    <div v-else-if="confirmationStatus && !actionResult" class="space-y-6">
      <div class="text-center">
        <Calendar class="mx-auto h-12 w-12 text-primary mb-4" />
        <h1 class="text-2xl font-bold tracking-tight mb-2">
          {{
            action === "confirm"
              ? t("external.confirmation.confirmAppointment")
              : t("external.confirmation.declineAppointment")
          }}
        </h1>
        <p class="text-muted-foreground">
          {{
            action === "confirm"
              ? t("external.confirmation.confirmMessage")
              : t("external.confirmation.declineMessage")
          }}
        </p>
      </div>

      <Card v-if="confirmationStatus.appointment">
        <CardHeader>
          <CardTitle>{{
            t("external.confirmation.appointmentDetails")
          }}</CardTitle>
        </CardHeader>
        <CardContent class="space-y-4">
          <div>
            <h3 class="font-medium text-lg">
              {{ confirmationStatus.appointment.title }}
            </h3>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p class="text-sm font-medium text-muted-foreground">
                {{ t("external.common.date") }}
              </p>
              <p>{{ formatDate(confirmationStatus.appointment.start) }}</p>
            </div>
            <div>
              <p class="text-sm font-medium text-muted-foreground">
                {{ t("external.common.time") }}
              </p>
              <p>
                {{ formatTime(confirmationStatus.appointment.start) }} -
                {{ formatTime(confirmationStatus.appointment.end) }}
              </p>
            </div>
          </div>

          <div v-if="confirmationStatus.appointment.calendar?.name">
            <p class="text-sm font-medium text-muted-foreground">
              {{ t("external.common.calendar") }}
            </p>
            <p>{{ confirmationStatus.appointment.calendar.name }}</p>
          </div>
        </CardContent>
      </Card>

      <div class="flex gap-4 justify-center">
        <Button
          v-if="action === 'confirm'"
          :disabled="isProcessing"
          class="min-w-[120px]"
          @click="handleConfirm"
        >
          <div v-if="isProcessing" class="flex items-center">
            <div
              class="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"
            ></div>
            {{ t("external.confirmation.confirming") }}
          </div>
          <div v-else class="flex items-center">
            <CheckCircle class="w-4 h-4 mr-2" />
            {{ t("external.confirmation.confirmAppointment") }}
          </div>
        </Button>

        <Button
          v-if="action === 'decline'"
          :disabled="isProcessing"
          variant="destructive"
          class="min-w-[120px]"
          @click="handleDecline"
        >
          <div v-if="isProcessing" class="flex items-center">
            <div
              class="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"
            ></div>
            {{ t("external.confirmation.declining") }}
          </div>
          <div v-else class="flex items-center">
            <X class="w-4 h-4 mr-2" />
            {{ t("external.confirmation.declineAppointment") }}
          </div>
        </Button>

        <Button
          v-if="!action"
          :disabled="isProcessing"
          class="min-w-[120px]"
          @click="handleConfirm"
        >
          <div v-if="isProcessing" class="flex items-center">
            <div
              class="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"
            ></div>
            {{ t("external.confirmation.confirming") }}
          </div>
          <div v-else class="flex items-center">
            <CheckCircle class="w-4 h-4 mr-2" />
            {{ t("external.common.confirm") }}
          </div>
        </Button>

        <Button
          v-if="!action"
          :disabled="isProcessing"
          variant="outline"
          class="min-w-[120px]"
          @click="handleDecline"
        >
          <div v-if="isProcessing" class="flex items-center">
            <div
              class="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2"
            ></div>
            {{ t("external.confirmation.declining") }}
          </div>
          <div v-else class="flex items-center">
            <X class="w-4 h-4 mr-2" />
            {{ t("external.confirmation.decline") }}
          </div>
        </Button>
      </div>
    </div>

    <!-- Invalid/Expired State -->
    <div v-else class="text-center py-16 space-y-4">
      <AlertCircle class="mx-auto h-12 w-12 text-muted-foreground" />
      <h2 class="text-xl font-semibold">
        {{ t("external.confirmation.invalidOrExpiredLink") }}
      </h2>
      <p class="text-muted-foreground">
        {{ t("external.confirmation.invalidOrExpiredMessage") }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import { useI18n } from "vue-i18n";
import { AlertCircle, Calendar, CheckCircle, X } from "lucide-vue-next";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import AppointmentService, {
  type AppointmentConfirmationStatus,
} from "@/services/appointment.service";

const { t } = useI18n();
const route = useRoute();

// Reactive state
const isLoading = ref(true);
const isProcessing = ref(false);
const error = ref<string | null>(null);
const confirmationStatus = ref<AppointmentConfirmationStatus | null>(null);
const actionResult = ref<{ message: string } | null>(null);

// Computed properties
const token = computed(() => route.params.token as string);
const action = computed(() => route.query.action as string | undefined);

// Methods
const formatDate = (dateString: string): string => {
  return new Date(dateString).toLocaleDateString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

const formatTime = (dateString: string): string => {
  return new Date(dateString).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const loadConfirmationStatus = async () => {
  if (!token.value) {
    error.value = t("external.confirmation.invalidToken");
    isLoading.value = false;
    return;
  }

  try {
    isLoading.value = true;
    error.value = null;

    const status = await AppointmentService.getConfirmationStatus(token.value);
    confirmationStatus.value = status;

    if (!status.appointment) {
      error.value = t("external.confirmation.invalidConfirmationLink");
    } else if (status.expired) {
      error.value = t("external.confirmation.linkExpired");
    }
  } catch (err: any) {
    error.value = err.message || t("external.confirmation.loadFailed");
    console.error("Failed to load confirmation status:", err);
  } finally {
    isLoading.value = false;
  }
};

const handleConfirm = async () => {
  if (!token.value || isProcessing.value) return;

  try {
    isProcessing.value = true;
    error.value = null;

    actionResult.value = await AppointmentService.confirmAppointment(
      token.value,
    );
  } catch (err: any) {
    error.value = err.message || t("external.confirmation.confirmFailed");
    console.error("Failed to confirm appointment:", err);
  } finally {
    isProcessing.value = false;
  }
};

const handleDecline = async () => {
  if (!token.value || isProcessing.value) return;

  try {
    isProcessing.value = true;
    error.value = null;

    actionResult.value = await AppointmentService.declineAppointment(
      token.value,
    );
  } catch (err: any) {
    error.value = err.message || t("external.confirmation.declineFailed");
    console.error("Failed to decline appointment:", err);
  } finally {
    isProcessing.value = false;
  }
};

onMounted(async () => {
  await loadConfirmationStatus();
});
</script>
