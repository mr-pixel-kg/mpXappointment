import { RouteRecordRaw } from "vue-router";

import Dashboard from "@/views/dashboard/HomeView.vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";

const dashboardRoutes: RouteRecordRaw = {
  path: "/dashboard/:orgId",
  name: "Organization",
  redirect: { name: "Home" },
  component: DashboardLayout,
  meta: { requiresAuth: true },
  children: [
    {
      path: "home",
      name: "Home",
      component: Dashboard,
    },
  ],

};

export default dashboardRoutes;
