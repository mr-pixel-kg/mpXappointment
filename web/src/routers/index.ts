import { createRouter, createWebHistory } from "vue-router";

import publicRoutes from "./public.routes";
import dashboardRoutes from "./dashboard.routes";

import { useAuthStore } from "@/stores/auth.store.ts";
import NotFound from "@/views/NotFound.vue";
import externalRoutes from "@/routers/external.routes.ts";

const router = createRouter({
  history: createWebHistory(),
  routes: [
    ...publicRoutes,
    dashboardRoutes,
    ...externalRoutes,
    {
      path: "/:pathMatch(.*)*",
      name: "NotFound",
      component: NotFound,
    },
  ],
});

router.beforeEach((to, from, next) => {
  const authStore = useAuthStore();

  if (to.meta.isExternal) {
    return next();
  }

  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    next({ name: "Login" });
  } else if (
    (to.name === "Login" || to.path === "/login") &&
    authStore.isAuthenticated
  ) {
    next({ name: "Dashboard" });
  } else {
    next();
  }
});

export default router;
