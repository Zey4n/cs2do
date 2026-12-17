import { CS2DOBoard } from "@/components/CS2DOBoard";
import { getBoardSnapshot } from "@/lib/data/server-queries";

export const dynamic = "force-dynamic";

interface HomePageProps {
  searchParams: Promise<{ auth_error?: string }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const snapshot = await getBoardSnapshot(params.auth_error ?? null);
  return (
    <CS2DOBoard
      initialSnapshot={snapshot}
      initialNowIso={new Date().toISOString()}
    />
  );
}
