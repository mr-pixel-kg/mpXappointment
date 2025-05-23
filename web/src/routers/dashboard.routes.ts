import { RouteRecordRaw } from "vue-router";

import HomeView from "@/views/dashboard/organizations/HomeView.vue";
import DashboardLayout from "@/layouts/DashboardLayout.vue";
import MembersView from "@/views/dashboard/members/MembersView.vue";
import ProfileView from "@/views/account/ProfileView.vue";
import SelectOrganizationView from "@/views/dashboard/SelectOrganizationView.vue";

const dashboardRoutes: RouteRecordRaw = {
  path: "/dashboard",
  name: "Dashboard",
  component: DashboardLayout,
  meta: { requiresAuth: true },
  children: [
    {
      path: "",
      name: "Select Organization",
      component: SelectOrganizationView,
    },
    {
      path: "account",
      name: "Account",
      redirect: { name: "Profile" },
      children: [
        {
          path: "profile",
          name: "Profile",
          component: ProfileView,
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
