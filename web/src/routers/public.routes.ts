import { RouteRecordRaw } from "vue-router";

import LoginView from "@/views/auth/LoginView.vue";
import RegisterView from "@/views/auth/RegisterView.vue";
import LogoutView from "@/views/auth/LogoutView.vue";
import EmailVerificationView from "@/views/auth/EmailVerificationView.vue";
import RequestPasswordResetView from "@/views/auth/RequestPasswordResetView.vue";
import ResetPasswordView from "@/views/auth/ResetPasswordView.vue";

const publicRoutes: RouteRecordRaw[] = [
  { path: "/login", name: "Login", component: LoginView },
  { path: "/register", name: "Register", component: RegisterView },
  { path: "/logout", name: "Logout", component: LogoutView },
  {
    path: "/verify-email",
    name: "EmailVerification",
    component: EmailVerificationView,
  },
  {
    path: "/request-password-reset",
    name: "RequestPasswordReset",
    component: RequestPasswordResetView,
  },
  {
    path: "/reset-password",
    name: "ResetPassword",
    component: ResetPasswordView,
  },
];

export default publicRoutes;
