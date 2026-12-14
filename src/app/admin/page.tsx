import type { Metadata } from "next";
import { AdminConsole } from "@/components/AdminConsole";
import { getAdminSnapshot } from "@/lib/data/server-queries";

export const metadata: Metadata = {
  title: "Admin",
};

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const snapshot = await getAdminSnapshot();
  return <AdminConsole initialSnapshot={snapshot} />;
}
