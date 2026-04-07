import { calculateCost } from "@/lib/pricing";
import { createAdminClient } from "@/lib/supabase/admin";
import { fetchUsageRows, sumTokens } from "@/lib/usage";

interface AuthIdentity {
  id: string;
  email?: string | null;
}

export interface ProfileStats {
  total_tokens: number;
  total_sessions: number;
  total_cost: number;
  this_week_tokens: number;
}

export interface ProfileData {
  name: string;
  email: string;
  stats: ProfileStats;
}

function getThisWeekMondayKST(): string {
  const now = new Date();
  const kstOffset = 9 * 60 * 60 * 1000;
  const kstNow = new Date(now.getTime() + kstOffset);
  const day = kstNow.getUTCDay();
  const diffToMonday = day === 0 ? 6 : day - 1;
  const mondayKST = new Date(kstNow);

  mondayKST.setUTCDate(mondayKST.getUTCDate() - diffToMonday);
  mondayKST.setUTCHours(0, 0, 0, 0);

  return new Date(mondayKST.getTime() - kstOffset).toISOString();
}

export async function getProfileData(user: AuthIdentity): Promise<ProfileData> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("users")
    .select("id, name, email")
    .eq("id", user.id)
    .single();

  const profile = (error || !data)
    ? { name: user.email?.split("@")[0] || "Unknown", email: user.email || "" }
    : data;

  const { rows: usageRows } = await fetchUsageRows(admin, {
    userId: user.id,
  });

  const mondayISO = getThisWeekMondayKST();
  let totalTokens = 0;
  let totalCost = 0;
  let thisWeekTokens = 0;
  const sessionIds = new Set<string>();

  for (const row of usageRows) {
    const tokens = sumTokens(row);

    totalTokens += tokens;
    totalCost += calculateCost({
      model: row.model || "unknown",
      input_tokens: row.input_tokens || 0,
      output_tokens: row.output_tokens || 0,
      cache_creation_tokens: row.cache_creation_tokens || 0,
      cache_read_tokens: row.cache_read_tokens || 0,
    });
    sessionIds.add(row.session_id);

    if (row.recorded_at && row.recorded_at >= mondayISO) {
      thisWeekTokens += tokens;
    }
  }

  return {
    name: profile.name || "Unknown",
    email: profile.email || user.email || "",
    stats: {
      total_tokens: totalTokens,
      total_sessions: sessionIds.size,
      total_cost: totalCost,
      this_week_tokens: thisWeekTokens,
    },
  };
}
