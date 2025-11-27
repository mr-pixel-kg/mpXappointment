<template>
  <div class="container mx-auto p-6 max-w-2xl">
    <div v-if="isLoading" class="text-center py-12">
      <div
        class="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"
      ></div>
      <p class="text-muted-foreground">
        {{ t("external.cancellation.loadingDetails") }}
      </p>
    </div>

    <div v-else-if="error" class="mb-6">
      <Alert variant="destructive">
        <AlertCircle class="h-4 w-4" />
        <AlertTitle>{{ t("external.common.error") }}</AlertTitle>
        <AlertDescription>{{ error }}</AlertDescription>
      </Alert>
    </div>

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

      <Card v-if="cancellationStatus?.appointment">
        <CardHeader>
          <CardTitle class="flex items-center gap-2">
            <Calendar class="h-5 w-5" />
            {{ t("external.cancellation.cancelledDetails") }}
          </CardTitle>
        </CardHeader>
        <CardContent class="space-y-4">
          <div>
            <h3 class="font-medium text-lg">
              {{ cancellationStatus.appointment.title }}
            </h3>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p class="text-sm font-medium text-muted-foreground">
                {{ t("external.common.date") }}
              </p>
              <p>{{ formatDate(cancellationStatus.appointment.start) }}</p>
            </div>
            <div>
              <p class="text-sm font-medium text-muted-foreground">
                {{ t("external.common.time") }}
              </p>
              <p>
                {{ formatTime(cancellationStatus.appointment.start) }} -
                {{ formatTime(cancellationStatus.appointment.end) }}
              </p>
            </div>
          </div>

          <div v-if="cancellationStatus.appointment.calendar?.name">
            <p class="text-sm font-medium text-muted-foreground">
              {{ t("external.common.calendar") }}
            </p>
            <p>{{ cancellationStatus.appointment.calendar.name }}</p>
          </div>
        </CardContent>
      </Card>
    </div>

    <div
      v-else-if="cancellationStatus?.alreadyCancelled"
      class="text-center py-16 space-y-4"
    >
      <AlertCircle class="mx-auto h-12 w-12 text-muted-foreground" />
      <h2 class="text-xl font-semibold">
        {{ t("external.cancellation.alreadyCancelled") }}
      </h2>
      <p class="text-muted-foreground">
        {{
          cancellationStatus.message ||
          t("external.cancellation.alreadyCancelledMessage")
        }}
      </p>
    </div>

    <div v-else-if="cancellationStatus && !actionResult" class="space-y-6">
      <div class="text-center">
        <Calendar class="mx-auto h-12 w-12 text-destructive mb-4" />
        <h1 class="text-2xl font-bold tracking-tight mb-2">
          {{ t("external.cancellation.cancelAppointment") }}
        </h1>
        <p class="text-muted-foreground">
          {{ t("external.cancellation.confirmCancelMessage") }}
        </p>
      </div>

      <Card v-if="cancellationStatus.appointment">
        <CardHeader>
          <CardTitle>{{
            t("external.cancellation.appointmentDetails")
          }}</CardTitle>
        </CardHeader>
        <CardContent class="space-y-4">
          <div>
            <h3 class="font-medium text-lg">
              {{ cancellationStatus.appointment.title }}
            </h3>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p class="text-sm font-medium text-muted-foreground">
                {{ t("external.common.date") }}
              </p>
              <p>{{ formatDate(cancellationStatus.appointment.start) }}</p>
            </div>
            <div>
              <p class="text-sm font-medium text-muted-foreground">
                {{ t("external.common.time") }}
              </p>
              <p>
                {{ formatTime(cancellationStatus.appointment.start) }} -
                {{ formatTime(cancellationStatus.appointment.end) }}
              </p>
            </div>
          </div>

          <div v-if="cancellationStatus.appointment.calendar?.name">
            <p class="text-sm font-medium text-muted-foreground">
              {{ t("external.common.calendar") }}
            </p>
            <p>{{ cancellationStatus.appointment.calendar.name }}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{{
            t("external.cancellation.cancellationReason")
          }}</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            v-model="cancellationReason"
            :placeholder="
              t('external.cancellation.cancellationReasonPlaceholder')
            "
            class="min-h-[100px]"
            :disabled="isProcessing"
          />
        </CardContent>
      </Card>

      <div class="flex gap-4 justify-center">
        <Button
          :disabled="isProcessing"
          variant="destructive"
          class="min-w-[120px]"
          @click="handleCancel"
        >
          <div v-if="isProcessing" class="flex items-center">
            <div
              class="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"
            ></div>
            {{ t("external.cancellation.cancelling") }}
          </div>
          <div v-else class="flex items-center">
            <X class="w-4 h-4 mr-2" />
            {{ t("external.cancellation.cancelAppointment") }}
          </div>
        </Button>
      </div>
    </div>

    <div v-else class="text-center py-16 space-y-4">
      <AlertCircle class="mx-auto h-12 w-12 text-muted-foreground" />
      <h2 class="text-xl font-semibold">
        {{ t("external.cancellation.invalidLink") }}
      </h2>
      <p class="text-muted-foreground">
        {{ t("external.cancellation.invalidLinkMessage") }}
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
import { Textarea } from "@/components/ui/textarea";
import AppointmentService from "@/services/appointment.service";

const { t } = useI18n();
const route = useRoute();

const isLoading = ref(true);
const isProcessing = ref(false);
const error = ref<string | null>(null);
const cancellationStatus = ref<{
  appointment?: {
    id: string;
    title: string;
    start: string;
    end: string;
    status: string;
    calendar?: {
      name: string;
    };
  };
  alreadyCancelled: boolean;
  message?: string;
} | null>(null);
const actionResult = ref<{ message: string } | null>(null);
const cancellationReason = ref("");

const appointmentId = computed(() => route.params.appointmentId as string);
const cancellationToken = computed(
  () => route.query.token as string | undefined,
);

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

const loadCancellationStatus = async () => {
  if (!appointmentId.value) {
    error.value = t("external.cancellation.invalidAppointmentId");
    isLoading.value = false;
    return;
  }

  try {
    isLoading.value = true;
    error.value = null;

    const status = await AppointmentService.getCancellationStatus(
      appointmentId.value,
      cancellationToken.value,
    );
    cancellationStatus.value = status;

    if (!status.appointment && !status.alreadyCancelled) {
      error.value = t("external.cancellation.invalidCancellationLink");
    }
  } catch (err: any) {
    error.value = err.message || t("external.cancellation.loadFailed");
    console.error("Failed to load cancellation status:", err);
  } finally {
    isLoading.value = false;
  }
};

const handleCancel = async () => {
  if (!appointmentId.value || isProcessing.value) return;

  try {
    isProcessing.value = true;
    error.value = null;

    actionResult.value = await AppointmentService.cancelAppointment(
      appointmentId.value,
      cancellationToken.value,
      cancellationReason.value || undefined,
    );
  } catch (err: any) {
    error.value = err.message || t("external.cancellation.cancelFailed");
    console.error("Failed to cancel appointment:", err);
  } finally {
    isProcessing.value = false;
  }
};

onMounted(async () => {
  await loadCancellationStatus();
});
</script>
