import { createApp } from "vue";
import { createPinia } from "pinia";
import piniaPluginPersistedstate from "pinia-plugin-persistedstate";

import "./style.css";
import router from "./routers";
import App from "./App.vue";
import WidgetApp from "./WidgetApp.vue";
import i18n from "./i18n";

import { useAuthStore } from "@/stores/auth.store.ts";
import { useOrganizationStore } from "@/stores/organization.store.ts";
import { useNotificationStore } from "@/stores/notification.store.ts";
import { useMembershipStore } from "@/stores/membership.store.ts";

const version = import.meta.env.VITE_APP_VERSION || "unknown";
const semverPattern = /^\d+\.\d+\.\d+/;
const versionDisplay = semverPattern.test(version) ? `v${version}` : version;

console.log(
  `%cmpXappointment ${versionDisplay}`,
  "color: #10b981; font-weight: bold;",
);

const matched = router.resolve(window.location.pathname);
const appContext = (matched.meta.appContext as string) || "authenticated";

console.log(
  `%cApp Context: ${appContext}`,
  "color: #3b82f6; font-weight: bold;",
);

if (appContext === "widget") {
  const app = createApp(WidgetApp);
  app.use(router);
  app.use(i18n);
  app.mount("#app");
} else if (appContext === "external") {
  const app = createApp(App);
  const pinia = createPinia();

  pinia.use(piniaPluginPersistedstate);
  app.use(pinia);
  app.use(router);
  app.use(i18n);
  app.mount("#app");
} else {
  const app = createApp(App);
  const pinia = createPinia();

  pinia.use(piniaPluginPersistedstate);
  app.use(pinia);
  app.use(router);
  app.use(i18n);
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
}
