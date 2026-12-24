import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { currentUser } from "@/lib/auth";

export const metadata = { title: "Create an account" };

export default async function Page() {
  if (await currentUser()) redirect("/dashboard");
  return <AuthForm mode="signup" />;
}
