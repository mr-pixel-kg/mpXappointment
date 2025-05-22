import { RouteRecordRaw } from "vue-router";

import HomeView from "@/views/dashboard/organizations/HomeView.vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import MembersView from "@/views/dashboard/members/MembersView.vue";

const dashboardRoutes: RouteRecordRaw = {
  path: "/dashboard",
  name: "Dashboard",
  component: DashboardLayout,
  meta: { requiresAuth: true },
  children: [
    {
      path: "account",
      name: "Account",
      redirect: { name: "Profile" },
      children: [
        {
          path: "profile",
          name: "Profile",
          component: HomeView,
        },
      ],
    },
    {
      path: "organization/:orgId",
      name: "Organization",
      redirect: { name: "Home" },
      children: [
        {
          path: "home",
          name: "Home",
          component: HomeView,
        },
        {
          path: "members",
          name: "Members",
          component: MembersView,
        },
      ],
    },
  ],
};

export default dashboardRoutes;
