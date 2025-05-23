import { createApp } from "vue";
import { createPinia } from "pinia";

import "./style.css";
import router from "./routers";
import App from "./App.vue";

import { useAuthStore } from "@/stores/auth.store.ts";

const app = createApp(App);

app.use(createPinia());
app.use(router);

app.mount("#app");
const auth = useAuthStore();
(async () => {
  await auth.hydrate();
})();
