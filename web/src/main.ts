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

const version = import.meta.env.VITE_APP_VERSION || "unknown";
const semverPattern = /^\d+\.\d+\.\d+/;
const versionDisplay = semverPattern.test(version) ? `v${version}` : version;

console.log(
  `%c🏷️ mpXappointment ${versionDisplay}`,
  "color: #10b981; font-weight: bold;",
);

const app = createApp(App);
const pinia = createPinia();

pinia.use(piniaPluginPersistedstate);

app.use(pinia);
app.use(router);

app.mount("#app");

router.isReady().then(async () => {
  const currentRoute = router.currentRoute.value;

  if (currentRoute.meta.requiresAuth) {
    const auth = useAuthStore();
    const notificationStore = useNotificationStore();
    useOrganizationStore();
    useMembershipStore();

    await auth.hydrate();
    await notificationStore.hydrate();

    setInterval(() => {
      notificationStore.hydrate();
    }, 60 * 1000);
  }
});
