<template>
  <div class="widget-wrapper" :class="{ dark: props.theme === 'dark' }">
    <WidgetLandscape
      v-if="isLandscape"
      :calendar="widgetCard.calendar.value"
      :is-loading="widgetCard.isLoading.value"
      :error="widgetCard.error.value"
      :booking-url="widgetCard.getBookingUrl()"
      :primary-color="props.primaryColor"
      :button-text="props.buttonText"
      :description="props.description"
      :enable-animations="props.enableAnimations"
      :card-border-radius="props.cardBorderRadius"
      :border-color="props.borderColor"
      :card-background-color="props.cardBackgroundColor"
      :icon-border-radius="props.iconBorderRadius"
      @retry="widgetCard.init()"
    />
    <WidgetPortrait
      v-else
      :calendar="widgetCard.calendar.value"
      :is-loading="widgetCard.isLoading.value"
      :error="widgetCard.error.value"
      :booking-url="widgetCard.getBookingUrl()"
      :primary-color="props.primaryColor"
      :button-text="props.buttonText"
      :description="props.description"
      :enable-animations="props.enableAnimations"
      :card-border-radius="props.cardBorderRadius"
      :border-color="props.borderColor"
      :card-background-color="props.cardBackgroundColor"
      :icon-border-radius="props.iconBorderRadius"
      @retry="widgetCard.init()"
    />
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import { useWidgetCard } from "./composables/use-widget-card.ts";
import type { WidgetProps } from "./types";
import WidgetPortrait from "./components/WidgetPortrait.vue";
import WidgetLandscape from "./components/WidgetLandscape.vue";

const props = withDefaults(defineProps<WidgetProps>(), {
  theme: "light",
  primaryColor: "#10b981",
  buttonText: "Book Now",
  description: "Schedule your appointment with us",
  enableAnimations: true,
});

const widgetCard = useWidgetCard(props.calendarSlug, props.organizationSlug);

const isLandscape = ref(window.innerWidth > window.innerHeight);

const handleResize = () => {
  isLandscape.value = window.innerWidth > window.innerHeight;
};

onMounted(() => {
  widgetCard.init();
  window.addEventListener("resize", handleResize);
});

onUnmounted(() => {
  window.removeEventListener("resize", handleResize);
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
</style>
