import { RouteRecordRaw } from "vue-router";

const externalRoutes: RouteRecordRaw[] = [
  {
    path: "/:orgSlug/:calendarSlug",
    name: "CalendarView",
    meta: { requiresAuth: false, isExternal: true, appContext: "external" },
    component: () => import("@/views/external/BookingView.vue"),
  },
];

export default externalRoutes;
