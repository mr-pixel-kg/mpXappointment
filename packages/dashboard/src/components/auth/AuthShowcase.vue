<script setup lang="ts">
import type { Component } from 'vue';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { CalendarDays, SlidersHorizontal, Users, BarChart3, Puzzle } from 'lucide-vue-next';
import { useShowcaseCarousel } from '@/composables/useShowcaseCarousel';
import ShowcaseMockupCalendar from './showcase/ShowcaseMockupCalendar.vue';
import ShowcaseMockupFormBuilder from './showcase/ShowcaseMockupFormBuilder.vue';
import ShowcaseMockupTeam from './showcase/ShowcaseMockupTeam.vue';
import ShowcaseMockupAnalytics from './showcase/ShowcaseMockupAnalytics.vue';
import ShowcaseMockupPlugins from './showcase/ShowcaseMockupPlugins.vue';

interface ShowcaseSlide {
  key: string;
  icon: Component;
  mockup: Component;
}

const { t } = useI18n();

const slides: ShowcaseSlide[] = [
  { key: 'calendars', icon: CalendarDays, mockup: ShowcaseMockupCalendar },
  { key: 'formBuilder', icon: SlidersHorizontal, mockup: ShowcaseMockupFormBuilder },
  { key: 'team', icon: Users, mockup: ShowcaseMockupTeam },
  { key: 'analytics', icon: BarChart3, mockup: ShowcaseMockupAnalytics },
  { key: 'plugins', icon: Puzzle, mockup: ShowcaseMockupPlugins },
];

const { currentSlide, isPaused, goTo, pauseCarousel, resumeCarousel } = useShowcaseCarousel(
  slides.length,
);

const activeSlide = computed(() => slides[currentSlide.value]);
</script>

<template>
  <div class="relative flex h-full flex-col items-center justify-center gap-8 p-10">
    <div class="showcase-grid pointer-events-none absolute inset-0" />
    <div
      class="bg-muted pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,hsl(var(--muted))_70%)]"
    />

    <div
      class="relative z-10 aspect-[4/3] w-full max-w-md"
      @mouseenter="pauseCarousel"
      @mouseleave="resumeCarousel"
    >
      <Transition name="showcase-mockup" mode="out-in">
        <component :is="activeSlide.mockup" :key="activeSlide.key" class="absolute inset-0" />
      </Transition>
    </div>

    <div
      class="relative z-10 h-32 w-full max-w-md text-center"
      @mouseenter="pauseCarousel"
      @mouseleave="resumeCarousel"
    >
      <Transition name="showcase-text" mode="out-in">
        <div :key="activeSlide.key">
          <div class="text-muted-foreground mb-2 flex items-center justify-center gap-1.5 text-xs">
            <component :is="activeSlide.icon" class="size-3.5" />
            <span>{{ t(`auth.showcase.${activeSlide.key}.label`) }}</span>
          </div>
          <h3 class="text-foreground mb-1.5 text-lg font-semibold">
            {{ t(`auth.showcase.${activeSlide.key}.title`) }}
          </h3>
          <p class="text-muted-foreground text-sm leading-relaxed">
            {{ t(`auth.showcase.${activeSlide.key}.description`) }}
          </p>
        </div>
      </Transition>
    </div>

    <div
      class="relative z-10 flex items-center gap-2"
      @mouseenter="pauseCarousel"
      @mouseleave="resumeCarousel"
    >
      <button
        v-for="(slide, index) in slides"
        :key="slide.key"
        :aria-label="`Go to slide ${index + 1}`"
        class="relative h-1.5 overflow-hidden rounded-full transition-all"
        :class="
          index === currentSlide
            ? 'bg-foreground/20 w-6'
            : 'bg-foreground/10 hover:bg-foreground/15 w-1.5'
        "
        @click="goTo(index)"
      >
        <div
          v-if="index === currentSlide && !isPaused"
          :key="`progress-${currentSlide}`"
          class="showcase-progress-bar bg-foreground/60 absolute inset-0 origin-left rounded-full"
        />
      </button>
    </div>
  </div>
</template>

<style scoped>
.showcase-grid {
  background-image:
    linear-gradient(hsl(var(--foreground) / 0.03) 1px, transparent 1px),
    linear-gradient(90deg, hsl(var(--foreground) / 0.03) 1px, transparent 1px);
  background-size: 24px 24px;
}

.showcase-mockup-enter-active,
.showcase-mockup-leave-active {
  transition:
    opacity 0.5s cubic-bezier(0.16, 1, 0.3, 1),
    transform 0.5s cubic-bezier(0.16, 1, 0.3, 1);
}
.showcase-mockup-enter-from {
  opacity: 0;
  transform: scale(0.97) translateY(8px);
}
.showcase-mockup-leave-to {
  opacity: 0;
  transform: scale(1.02) translateY(-8px);
}

.showcase-text-enter-active,
.showcase-text-leave-active {
  transition:
    opacity 0.4s cubic-bezier(0.16, 1, 0.3, 1),
    transform 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}
.showcase-text-enter-from {
  opacity: 0;
  transform: translateY(12px);
}
.showcase-text-leave-to {
  opacity: 0;
  transform: translateY(-12px);
}

.showcase-progress-bar {
  will-change: transform;
  animation: showcase-progress 6s linear forwards;
}

@keyframes showcase-progress {
  from {
    transform: scaleX(0);
  }
  to {
    transform: scaleX(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .showcase-mockup-enter-active,
  .showcase-mockup-leave-active,
  .showcase-text-enter-active,
  .showcase-text-leave-active {
    transition-duration: 0.01ms;
  }
}
</style>
