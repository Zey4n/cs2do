import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminConsole, type AdminTab } from "@/components/AdminConsole";
import { getAdminSnapshot } from "@/lib/data/server-queries";

export const metadata: Metadata = {
  title: "Admin",
};

export const dynamic = "force-dynamic";

const TABS: AdminTab[] = ["queue", "courses", "members"];

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const [snapshot, { tab }] = await Promise.all([
    getAdminSnapshot(),
    searchParams,
  ]);
  if (snapshot.mode === "supabase" && !snapshot.currentUser) {
    redirect("/auth/google?next=/admin");
  }
  return (
    <AdminConsole
      initialSnapshot={snapshot}
      initialTab={TABS.find((id) => id === tab) ?? "queue"}
    />
  );
}
