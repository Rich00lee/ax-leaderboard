import { redirect } from "next/navigation";
import LeaderboardClient from "@/components/LeaderboardClient";
import { getLeaderboardPayload } from "@/lib/leaderboard-data";
import { createClient } from "@/lib/supabase/server";
import type { Period } from "@/lib/leaderboard";

const DEFAULT_PERIOD: Period = "weekly";

export default async function Home() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const initialPayload = await getLeaderboardPayload(DEFAULT_PERIOD);

  return (
    <LeaderboardClient
      currentUserId={user.id}
      initialPayload={initialPayload}
      initialPeriod={DEFAULT_PERIOD}
    />
  );
}
