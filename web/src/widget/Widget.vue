<template>
  <div class="widget-wrapper" :class="{ dark: props.theme === 'dark' }">
    <Card
      class="widget-card shadow-none"
      :class="{ 'animate-enabled': props.enableAnimations }"
    >
      <CardHeader class="text-center flex-shrink-0 widget-header">
        <div class="flex justify-center mb-4">
          <Avatar class="h-25 rounded-md w-25">
            <AvatarImage
              v-if="widgetCard.calendar.value?.icon?.url"
              class="rounded-none"
              :src="widgetCard.calendar.value.icon.url"
              :alt="widgetCard.calendar.value.name"
            />
            <AvatarFallback class="rounded-none">
              <Calendar class="h-10 w-10" />
            </AvatarFallback>
          </Avatar>
        </div>
        <CardTitle v-if="widgetCard.calendar.value">{{
          widgetCard.calendar.value.name
        }}</CardTitle>
        <CardTitle v-else>Loading...</CardTitle>
        <CardDescription v-if="widgetCard.calendar.value?.description">
          {{ widgetCard.calendar.value.description }}
        </CardDescription>
        <CardDescription v-else-if="widgetCard.calendar.value">
          {{ props.description }}
        </CardDescription>
      </CardHeader>

      <div class="flex-grow"></div>

      <CardContent
        v-if="widgetCard.isLoading.value"
        class="flex-shrink-0 widget-content"
      >
        <div class="flex flex-col items-center justify-center py-8 space-y-4">
          <div
            class="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"
          ></div>
          <p class="text-sm text-muted-foreground">Loading...</p>
        </div>
      </CardContent>

      <CardContent
        v-else-if="widgetCard.error.value"
        class="flex-shrink-0 widget-content"
      >
        <Alert variant="destructive">
          <AlertCircle class="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>
            {{ widgetCard.error.value }}
          </AlertDescription>
        </Alert>
        <div class="mt-4 flex justify-center">
          <Button variant="outline" @click="widgetCard.init()">
            Try Again
          </Button>
        </div>
      </CardContent>

      <CardContent
        v-else-if="widgetCard.calendar.value"
        class="flex-shrink-0 widget-content"
      >
        <Button
          :as-child="true"
          class="w-full"
          :style="primaryColor ? { backgroundColor: primaryColor } : {}"
        >
          <a
            :href="widgetCard.getBookingUrl()"
            target="_blank"
            rel="noopener noreferrer"
          >
            {{ buttonText || "Book Now" }}
            <ArrowRight class="ml-2 h-4 w-4" />
          </a>
        </Button>
      </CardContent>

      <CardFooter class="justify-center flex-shrink-0 widget-footer">
        <p class="text-xs text-muted-foreground">
          Powered by
          <a
            href="https://www.mpxappointment.app"
            target="_blank"
            rel="noopener noreferrer"
            class="underline hover:text-primary"
          >
            mpXappointment
          </a>
        </p>
      </CardFooter>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from "vue";
import { Calendar, ArrowRight, AlertCircle } from "lucide-vue-next";
import { useWidgetCard } from "./composables/use-widget-card.ts";
import type { WidgetProps } from "./types";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const props = withDefaults(defineProps<WidgetProps>(), {
  theme: "light",
  primaryColor: "#10b981",
  buttonText: "Book Now",
  description: "Schedule your appointment with us",
  enableAnimations: true,
});

const widgetCard = useWidgetCard(props.calendarSlug, props.organizationSlug);

onMounted(() => {
  widgetCard.init();
});
</script>

<style scoped>
.widget-wrapper {
  width: 100vw;
  height: 100vh;
  padding: 0;
  margin: 0;
  display: flex;
  align-items: stretch;
  overflow: hidden;
}

.widget-card {
  width: 100% !important;
  height: 100% !important;
  display: flex !important;
  flex-direction: column !important;
  overflow: visible;
}

.flex-grow {
  flex-grow: 1;
  min-height: 1rem;
}

.flex-shrink-0 {
  flex-shrink: 0;
}

@keyframes fadeSlideUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.widget-card.animate-enabled .widget-header {
  opacity: 0;
  animation: fadeSlideUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) 0.1s forwards;
}

.widget-card.animate-enabled .widget-content {
  opacity: 0;
  animation: fadeSlideUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) 0.3s forwards;
}

.widget-card.animate-enabled .widget-footer {
  opacity: 0;
  animation: fadeSlideUp 0.6s cubic-bezier(0.4, 0, 0.2, 1) 0.5s forwards;
}

.widget-header,
.widget-content,
.widget-footer {
  will-change: opacity, transform;
  backface-visibility: hidden;
  -webkit-font-smoothing: antialiased;
}
</style>
