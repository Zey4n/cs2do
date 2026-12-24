import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminConsole } from "@/components/AdminConsole";
import { getAdminSnapshot } from "@/lib/data/server-queries";

export const metadata: Metadata = {
  title: "Admin",
};

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const snapshot = await getAdminSnapshot();
  if (snapshot.mode === "supabase" && !snapshot.currentUser) {
    redirect("/auth/google?next=/admin");
  }
  return <AdminConsole initialSnapshot={snapshot} />;
}
