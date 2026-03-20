<script setup lang="ts">
import { ref } from 'vue';
import { withBase } from 'vitepress';
import { isDropdown, useNavigation } from '../composables/useNavigation';

const { currentNav, isActive } = useNavigation();

const openFlyout = ref<string | null>(null);
</script>

<template>
  <nav
    aria-label="Main Navigation"
    class="NavSwitcher"
  >
    <template
      v-for="item in currentNav"
      :key="item.text"
    >
      <a
        v-if="!isDropdown(item)"
        :href="withBase(item.link)"
        class="NavSwitcherLink"
        :class="{ active: isActive(item) }"
      >
        {{ item.text }}
      </a>

      <div
        v-else
        class="NavSwitcherFlyout"
        :class="{ open: openFlyout === item.text }"
        @mouseenter="openFlyout = item.text"
        @mouseleave="openFlyout = null"
      >
        <button
          type="button"
          class="NavSwitcherFlyout-button"
          :class="{ active: isActive(item) }"
          aria-haspopup="true"
          @click="openFlyout = openFlyout === item.text ? null : item.text"
        >
          <span class="NavSwitcherFlyout-button-text">{{ item.text }}</span>
          <span class="vpi-chevron-down NavSwitcherFlyout-button-icon" />
        </button>
        <div class="NavSwitcherFlyout-menu">
          <div class="NavSwitcherFlyout-menu-items">
            <a
              v-for="child in item.items"
              :key="child.link"
              :href="withBase(child.link)"
              class="NavSwitcherFlyout-menu-link"
            >
              {{ child.text }}
            </a>
          </div>
        </div>
      </div>
    </template>
  </nav>
</template>

<style scoped>
.NavSwitcher {
  display: none;
  align-items: center;
  order: 1;
}

@media (min-width: 768px) {
  .NavSwitcher {
    display: flex;
  }
}

.NavSwitcherLink {
  display: flex;
  align-items: center;
  padding: 0 12px;
  line-height: var(--vp-nav-height);
  font-size: 14px;
  font-weight: 500;
  color: var(--vp-c-text-1);
  text-decoration: none;
  transition: color 0.25s;
}

.NavSwitcherLink:hover,
.NavSwitcherLink.active {
  color: var(--vp-c-brand-1);
}

.NavSwitcherFlyout {
  position: relative;
}

.NavSwitcherFlyout-button {
  display: flex;
  align-items: center;
  padding: 0 12px;
  line-height: var(--vp-nav-height);
  font-size: 14px;
  font-weight: 500;
  color: var(--vp-c-text-1);
  background: transparent;
  border: none;
  cursor: pointer;
  transition: color 0.25s;
}

.NavSwitcherFlyout-button:hover,
.NavSwitcherFlyout-button.active {
  color: var(--vp-c-brand-1);
}

.NavSwitcherFlyout-button-icon {
  margin-left: 4px;
  width: 14px;
  height: 14px;
  fill: currentColor;
}

.NavSwitcherFlyout-menu {
  position: absolute;
  top: calc(var(--vp-nav-height) / 2 + 20px);
  right: 0;
  opacity: 0;
  visibility: hidden;
  transition:
    opacity 0.25s,
    visibility 0.25s,
    transform 0.25s;
}

.NavSwitcherFlyout.open .NavSwitcherFlyout-menu {
  opacity: 1;
  visibility: visible;
  transform: translateY(0);
}

.NavSwitcherFlyout-menu-items {
  min-width: 128px;
  padding: 12px;
  background-color: var(--vp-c-bg-elv);
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  box-shadow: var(--vp-shadow-3);
}

.NavSwitcherFlyout-menu-link {
  display: block;
  padding: 0 12px;
  line-height: 32px;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  color: var(--vp-c-text-1);
  text-decoration: none;
  white-space: nowrap;
  transition:
    color 0.25s,
    background-color 0.25s;
}

.NavSwitcherFlyout-menu-link:hover {
  color: var(--vp-c-brand-1);
  background-color: var(--vp-c-default-soft);
}
</style>
