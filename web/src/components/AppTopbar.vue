<script setup>
import { ref } from 'vue';
import Button from 'primevue/button';
import Card from 'primevue/card';
import Dialog from 'primevue/dialog';
import ToggleButton from 'primevue/togglebutton';
import InputText from 'primevue/inputtext';

const showModal = ref(false);
const darkMode = ref(false);
const notificationsEnabled = ref(true);
const username = ref("JohnDoe");

const openModal = () => {
  showModal.value = true;
};

const closeModal = () => {
  showModal.value = false;
};
</script>

<template>
  <Card class="max-w-7xl mx-auto w-full">
    <template #content>
      <div class="flex justify-between items-center">
        <div class="flex items-center gap-3">
          <div class="size-11 rounded-sm bg-[#C7D400]"></div>
          <div class="hidden sm:flex flex-col">
            <span class="text-xl font-light text-surface-700">mpXappointment</span>
            <span class="text-sm font-medium text-primary">Vite + Tailwind4 + PrimeVue + TypeScript</span>
          </div>
        </div>
        <div>
          <Button icon="pi pi-cog" text rounded aria-label="Settings" @click="openModal" />
        </div>
      </div>
    </template>
  </Card>

  <!-- PrimeVue Dialog Modal -->
  <Dialog
      v-model:visible="showModal"
      header="Settings"
      modal
      :closable="true"
      :style="{ width: '50vw' }"
  >
    <div class="p-fluid">
      <!-- Dark Mode Switch -->
      <div class="field">
        <label for="darkMode" class="block text-sm font-medium">Dark Mode</label>
        <ToggleButton
            id="darkMode"
            v-model="darkMode"
            onLabel="On"
            offLabel="Off"
            class="w-full"
        />
      </div>

      <!-- Notifications Switch -->
      <div class="field mt-3">
        <label for="notifications" class="block text-sm font-medium">Enable Notifications</label>
        <ToggleButton
            id="notifications"
            v-model="notificationsEnabled"
            onLabel="On"
            offLabel="Off"
            class="w-full"
        />
      </div>

      <!-- Username Input -->
      <div class="field mt-3">
        <label for="username" class="block text-sm font-medium">Username</label>
        <InputText
            id="username"
            v-model="username"
            class="w-full"
            placeholder="Enter your username"
        />
      </div>

      <!-- Save Changes Button -->
      <div class="mt-4 flex justify-end">
        <Button label="Save Changes" icon="pi pi-save" @click="closeModal" />
      </div>
    </div>
  </Dialog>
</template>

