import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/utils/auth";

export default async function DashboardIndexPage() {
  const profile = await getCurrentProfile();

  if (!profile) redirect("/login");

  redirect(`/dashboard/${profile.role}`);
}
