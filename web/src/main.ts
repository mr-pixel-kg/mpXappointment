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

// Intentional type error for testing
const testString: string = 42;

// Intentional linting error (unused variable)
const unusedVariable = "this will trigger linting error";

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
