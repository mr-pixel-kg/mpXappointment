import { ref, watch } from 'vue';
import { useIntervalFn, useDocumentVisibility } from '@vueuse/core';

const SLIDE_INTERVAL = 6000;

export function useShowcaseCarousel(totalSlides: number) {
  const currentSlide = ref(0);
  const isPaused = ref(false);
  const visibility = useDocumentVisibility();

  const { pause, resume, isActive } = useIntervalFn(() => {
    if (!isPaused.value) {
      currentSlide.value = (currentSlide.value + 1) % totalSlides;
    }
  }, SLIDE_INTERVAL);

  watch(visibility, (state) => {
    if (state === 'hidden') {
      pause();
    } else if (!isPaused.value) {
      resume();
    }
  });

  function goTo(index: number) {
    currentSlide.value = index;
    if (!isPaused.value) {
      pause();
      resume();
    }
  }

  function pauseCarousel() {
    isPaused.value = true;
    pause();
  }

  function resumeCarousel() {
    isPaused.value = false;
    resume();
  }

  return { currentSlide, isPaused, isActive, goTo, pauseCarousel, resumeCarousel };
}
