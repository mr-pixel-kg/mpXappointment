import { createApp } from "vue";
import { createPinia } from "pinia";
import piniaPluginPersistedstate from "pinia-plugin-persistedstate";

import "./style.css";
import router from "./routers";
import App from "./App.vue";

import { useAuthStore } from "@/stores/auth.store.ts";
import { useOrganizationStore } from "@/stores/organization.store.ts";
import { useNotificationStore } from "@/stores/notification.store.ts";
import { useMembershipStore } from "@/stores/membership.store.ts";

const app = createApp(App);
const pinia = createPinia();

app.use(pinia);
app.use(router);
pinia.use(piniaPluginPersistedstate);

app.mount("#app");
const auth = useAuthStore();
useOrganizationStore();
useMembershipStore();
const notificationStore = useNotificationStore();
(async () => {
  await auth.hydrate();
  await notificationStore.hydrate();
  setInterval(() => {
    notificationStore.hydrate();
  }, 60 * 1000);
})();
