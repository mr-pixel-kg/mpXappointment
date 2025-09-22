<template>
  <div class="container mx-auto p-6 max-w-2xl">
    <!-- Loading State -->
    <div v-if="isLoading" class="text-center py-12">
      <div
        class="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"
      ></div>
      <p class="text-muted-foreground">Loading appointment details...</p>
    </div>

    <!-- Error State -->
    <div v-else-if="error" class="mb-6">
      <Alert variant="destructive">
        <AlertCircle class="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>{{ error }}</AlertDescription>
      </Alert>
    </div>

    <!-- Success State -->
    <div v-else-if="actionResult" class="space-y-6">
      <Alert variant="default" class="border-green-200 bg-green-50">
        <CheckCircle class="h-4 w-4 text-green-600" />
        <AlertTitle class="text-green-800">Success!</AlertTitle>
        <AlertDescription class="text-green-700">
          {{ actionResult.message }}
        </AlertDescription>
      </Alert>

      <Card v-if="confirmationStatus?.appointment" class="border-0 shadow-lg">
        <CardHeader>
          <CardTitle class="flex items-center gap-2">
            <Calendar class="h-5 w-5" />
            Appointment Details
          </CardTitle>
        </CardHeader>
        <CardContent class="space-y-4">
          <div>
            <h3 class="font-medium text-lg">
              {{ confirmationStatus.appointment.title }}
            </h3>
            <p
              v-if="confirmationStatus.appointment.description"
              class="text-muted-foreground"
            >
              {{ confirmationStatus.appointment.description }}
            </p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p class="text-sm font-medium text-muted-foreground">Date</p>
              <p>{{ formatDate(confirmationStatus.appointment.start) }}</p>
            </div>
            <div>
              <p class="text-sm font-medium text-muted-foreground">Time</p>
              <p>
                {{ formatTime(confirmationStatus.appointment.start) }} -
                {{ formatTime(confirmationStatus.appointment.end) }}
              </p>
            </div>
          </div>

          <div v-if="confirmationStatus.appointment.calendar?.name">
            <p class="text-sm font-medium text-muted-foreground">Calendar</p>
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
            action === "confirm" ? "Confirm Appointment" : "Decline Appointment"
          }}
        </h1>
        <p class="text-muted-foreground">
          {{
            action === "confirm"
              ? "Please review and confirm your appointment details below."
              : "Are you sure you want to decline this appointment?"
          }}
        </p>
      </div>

      <Card v-if="confirmationStatus.appointment" class="border-0 shadow-lg">
        <CardHeader>
          <CardTitle>Appointment Details</CardTitle>
        </CardHeader>
        <CardContent class="space-y-4">
          <div>
            <h3 class="font-medium text-lg">
              {{ confirmationStatus.appointment.title }}
            </h3>
            <p
              v-if="confirmationStatus.appointment.description"
              class="text-muted-foreground"
            >
              {{ confirmationStatus.appointment.description }}
            </p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p class="text-sm font-medium text-muted-foreground">Date</p>
              <p>{{ formatDate(confirmationStatus.appointment.start) }}</p>
            </div>
            <div>
              <p class="text-sm font-medium text-muted-foreground">Time</p>
              <p>
                {{ formatTime(confirmationStatus.appointment.start) }} -
                {{ formatTime(confirmationStatus.appointment.end) }}
              </p>
            </div>
          </div>

          <div v-if="confirmationStatus.appointment.calendar?.name">
            <p class="text-sm font-medium text-muted-foreground">Calendar</p>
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
            Confirming...
          </div>
          <div v-else class="flex items-center">
            <CheckCircle class="w-4 h-4 mr-2" />
            Confirm Appointment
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
            Declining...
          </div>
          <div v-else class="flex items-center">
            <X class="w-4 h-4 mr-2" />
            Decline Appointment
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
            Confirming...
          </div>
          <div v-else class="flex items-center">
            <CheckCircle class="w-4 h-4 mr-2" />
            Confirm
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
            Declining...
          </div>
          <div v-else class="flex items-center">
            <X class="w-4 h-4 mr-2" />
            Decline
          </div>
        </Button>
      </div>
    </div>

    <!-- Invalid/Expired State -->
    <div v-else class="text-center py-16 space-y-4">
      <AlertCircle class="mx-auto h-12 w-12 text-muted-foreground" />
      <h2 class="text-xl font-semibold">Invalid or Expired Link</h2>
      <p class="text-muted-foreground">
        This confirmation link is no longer valid or has expired. Please contact
        the appointment organizer if you need assistance.
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import { AlertCircle, CheckCircle, Calendar, X } from "lucide-vue-next";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import AppointmentService, {
  type AppointmentConfirmationStatus,
} from "@/services/appointment.service";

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
    error.value = "Invalid confirmation token.";
    isLoading.value = false;
    return;
  }

  try {
    isLoading.value = true;
    error.value = null;

    const status = await AppointmentService.getConfirmationStatus(token.value);
    confirmationStatus.value = status;

    if (!status.appointment) {
      error.value = "This confirmation link is not valid.";
    } else if (status.expired) {
      error.value = "This confirmation link has expired.";
    }
  } catch (err: any) {
    error.value = err.message || "Failed to load confirmation details.";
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

    const result = await AppointmentService.confirmAppointment(token.value);
    actionResult.value = result;
  } catch (err: any) {
    error.value = err.message || "Failed to confirm appointment.";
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

    const result = await AppointmentService.declineAppointment(token.value);
    actionResult.value = result;
  } catch (err: any) {
    error.value = err.message || "Failed to decline appointment.";
    console.error("Failed to decline appointment:", err);
  } finally {
    isProcessing.value = false;
  }
};

// Auto-execute action if specified in query params
const executeAutoAction = async () => {
  if (
    !action.value ||
    !confirmationStatus.value?.appointment ||
    confirmationStatus.value.expired
  ) {
    return;
  }

  // Small delay to let user see the appointment details
  await new Promise((resolve) => setTimeout(resolve, 1000));

  if (action.value === "confirm") {
    await handleConfirm();
  } else if (action.value === "decline") {
    await handleDecline();
  }
};

// Lifecycle
onMounted(async () => {
  await loadConfirmationStatus();

  // Auto-execute action if everything is valid
  if (!error.value && confirmationStatus.value?.isValid) {
    await executeAutoAction();
  }
});
</script>
