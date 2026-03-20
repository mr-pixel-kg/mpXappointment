<script setup lang="ts">
import { ref } from 'vue';
import { withBase } from 'vitepress';
import { isDropdown, useNavigation } from '../composables/useNavigation';

const { currentNav, isActive } = useNavigation();

const openSections = ref<Record<string, boolean>>({});

function toggleSection(text: string) {
  openSections.value[text] = !openSections.value[text];
}
</script>

<template>
  <nav
    aria-label="Main Navigation"
    class="NavSwitcherScreen"
  >
    <template
      v-for="item in currentNav"
      :key="item.text"
    >
      <a
        v-if="!isDropdown(item)"
        :href="withBase(item.link)"
        class="NavSwitcherScreenLink"
        :class="{ active: isActive(item) }"
      >
        {{ item.text }}
      </a>

      <div
        v-else
        class="NavSwitcherScreenGroup"
        :class="{ open: openSections[item.text] }"
      >
        <button
          class="NavSwitcherScreenGroup-button"
          :class="{ active: isActive(item) }"
          :aria-expanded="openSections[item.text] || false"
          @click="toggleSection(item.text)"
        >
          <span class="NavSwitcherScreenGroup-button-text">{{ item.text }}</span>
          <span class="vpi-plus NavSwitcherScreenGroup-button-icon" />
        </button>

        <div class="NavSwitcherScreenGroup-items">
          <a
            v-for="child in item.items"
            :key="child.link"
            :href="withBase(child.link)"
            class="NavSwitcherScreenGroup-link"
          >
            {{ child.text }}
          </a>
        </div>
      </div>
    </template>
  </nav>
</template>

<style scoped>
.NavSwitcherScreenLink {
  display: block;
  padding: 12px 0;
  border-bottom: 1px solid var(--vp-c-divider);
  font-size: 14px;
  font-weight: 500;
  line-height: 24px;
  color: var(--vp-c-text-1);
  text-decoration: none;
  transition: color 0.25s;
}

.NavSwitcherScreenLink:hover,
.NavSwitcherScreenLink.active {
  color: var(--vp-c-brand-1);
}

.NavSwitcherScreenGroup {
  border-bottom: 1px solid var(--vp-c-divider);
  height: 48px;
  overflow: hidden;
  transition: border-color 0.5s;
}

.NavSwitcherScreenGroup.open {
  height: auto;
  padding-bottom: 10px;
}

.NavSwitcherScreenGroup-button {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  padding: 12px 4px 11px 0;
  font-size: 14px;
  font-weight: 500;
  line-height: 24px;
  color: var(--vp-c-text-1);
  background: transparent;
  border: none;
  cursor: pointer;
  transition: color 0.25s;
}

.NavSwitcherScreenGroup-button:hover,
.NavSwitcherScreenGroup-button.active {
  color: var(--vp-c-brand-1);
}

.NavSwitcherScreenGroup-button-icon {
  width: 14px;
  height: 14px;
  fill: var(--vp-c-text-3);
  transition: transform 0.25s;
}

.NavSwitcherScreenGroup.open .NavSwitcherScreenGroup-button-icon {
  transform: rotate(45deg);
}

.NavSwitcherScreenGroup-items {
  visibility: hidden;
}

.NavSwitcherScreenGroup.open .NavSwitcherScreenGroup-items {
  visibility: visible;
}

.NavSwitcherScreenGroup-link {
  display: block;
  padding: 6px 0 6px 12px;
  font-size: 14px;
  font-weight: 500;
  line-height: 24px;
  color: var(--vp-c-text-1);
  text-decoration: none;
  transition: color 0.25s;
}

.NavSwitcherScreenGroup-link:hover {
  color: var(--vp-c-brand-1);
}
</style>
