import type { Metadata } from "next";
import { Suspense } from "react";
import AuthExperience from "@/components/auth/auth-experience";
import "@/styles/launch.css";
import "@/styles/auth.css";
export const metadata: Metadata = {
  title: "Log in — Easy Shop",
  robots: { index: false, follow: false },
};
export default function LoginPage() {
  return (
    <Suspense>
      <AuthExperience mode="login" />
    </Suspense>
  );
}
