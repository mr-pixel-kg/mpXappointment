import { RouteRecordRaw } from "vue-router";

import CalendarView from "@/views/external/BookingView.vue";

const externalRoutes: RouteRecordRaw[] = [
  {
    path: "/:orgSlug/:calendarSlug",
    name: "CalendarView",
    meta: { requiresAuth: false, isExternal: true },
    component: CalendarView,
  },
];

export default externalRoutes;
