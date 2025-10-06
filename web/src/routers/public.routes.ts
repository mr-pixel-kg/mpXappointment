import { RouteRecordRaw } from "vue-router";

const publicRoutes: RouteRecordRaw[] = [
  { path: "/", redirect: "/dashboard" },
  {
    path: "/login",
    name: "Login",
    component: () => import("@/views/auth/LoginView.vue"),
  },
  {
    path: "/register",
    name: "Register",
    component: () => import("@/views/auth/RegisterView.vue"),
  },
  {
    path: "/logout",
    name: "Logout",
    component: () => import("@/views/auth/LogoutView.vue"),
  },
  {
    path: "/verify-email",
    name: "EmailVerification",
    component: () => import("@/views/auth/EmailVerificationView.vue"),
  },
  {
    path: "/request-password-reset",
    name: "RequestPasswordReset",
    component: () => import("@/views/auth/RequestPasswordResetView.vue"),
  },
  {
    path: "/reset-password",
    name: "ResetPassword",
    component: () => import("@/views/auth/ResetPasswordView.vue"),
  },
  {
    path: "/appointments/confirm/:token",
    name: "AppointmentConfirmation",
    component: () => import("@/views/external/AppointmentConfirmationView.vue"),
  },
  {
    path: "/appointments/cancel/:appointmentId",
    name: "AppointmentCancellation",
    component: () => import("@/views/external/AppointmentCancellationView.vue"),
  },
  {
    path: "/invite/:identifier",
    name: "Invite",
    component: () => import("@/views/auth/InviteView.vue"),
  },
];

export default publicRoutes;
