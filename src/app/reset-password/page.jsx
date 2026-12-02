import { redirect } from "next/navigation";

export default function ResetPassword() {
  redirect("/api/auth/login");
}
