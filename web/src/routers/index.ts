import { createRouter, createWebHistory } from "vue-router";
import { isUUID } from "validator";

import publicRoutes from "./public.routes";
import dashboardRoutes from "./dashboard.routes";
import embedRoutes from "./embed.routes";

import { useAuthStore } from "@/stores/auth.store.ts";
import externalRoutes from "@/routers/external.routes.ts";
import externalService from "@/services/external.service.ts";

const router = createRouter({
  history: createWebHistory(),
  routes: [
    ...publicRoutes,
    dashboardRoutes,
    ...embedRoutes,
    ...externalRoutes,
    {
      path: "/:pathMatch(.*)*",
      name: "NotFound",
      component: () => import("@/views/NotFound.vue"),
    },
  ],
});

router.beforeEach((to, from, next) => {
  if (to.meta.isExternal) {
    return next();
  }

  const authStore = useAuthStore();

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

router.beforeEach(async (to, from, next) => {
  const { orgSlug, calendarSlug } = to.params;

  const isOrgUUID = typeof orgSlug === "string" && isUUID(orgSlug);
  const isCalendarUUID =
    typeof calendarSlug === "string" && isUUID(calendarSlug);

  if (isOrgUUID || isCalendarUUID) {
    try {
      const resolved = await externalService.getSlugsById(
        isCalendarUUID ? String(calendarSlug) : "",
        isOrgUUID ? String(orgSlug) : "",
      );

      return next({
        name: to.name || undefined,
        params: {
          ...to.params,
          orgSlug: isOrgUUID ? resolved.organizationSlug : orgSlug,
          calendarSlug: isCalendarUUID ? resolved.calendarSlug : calendarSlug,
        },
        query: to.query,
        hash: to.hash,
        replace: true,
      });
    } catch (err) {
      console.error("Failed to resolve slugs from UUIDs", err);
      return next(false);
    }
  }

  return next();
});

export default router;
