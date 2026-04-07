import { createAdminClient } from "@/lib/supabase/admin";
import { isEventVisible, calculateEventStatus, EVENT_CONFIG } from "@/lib/event";
import { isAprilFools } from "@/lib/april-fools";
import { aggregateUsers, fetchUsageRows, sumTokens } from "@/lib/usage";
import type { LeaderboardEntry, Period } from "@/lib/leaderboard";

export interface LeaderboardPayload {
  leaderboard: LeaderboardEntry[];
  period: Period;
  last_updated: string | null;
  event_active: boolean;
  april_fools: boolean;
}

function normalizePeriod(period: string): Period {
  switch (period) {
    case "daily":
    case "weekly":
    case "monthly":
    case "all":
      return period;
    default:
      return "all";
  }
}

function getPeriodRange(period: Period): { start: Date; end: Date } {
  const now = new Date();
  const kstOffset = 9 * 60 * 60 * 1000;
  const kstNow = new Date(now.getTime() + kstOffset);
  const kstToday = new Date(kstNow.getFullYear(), kstNow.getMonth(), kstNow.getDate());
  const utcTodayStart = new Date(kstToday.getTime() - kstOffset);

  switch (period) {
    case "daily":
      return { start: utcTodayStart, end: now };
    case "weekly": {
      const day = kstToday.getDay();
      const mondayOffset = day === 0 ? 6 : day - 1;
      const monday = new Date(kstToday.getTime() - mondayOffset * 86400000 - kstOffset);
      return { start: monday, end: now };
    }
    case "monthly": {
      const monthStart = new Date(kstNow.getFullYear(), kstNow.getMonth(), 1);
      return { start: new Date(monthStart.getTime() - kstOffset), end: now };
    }
    case "all":
    default:
      return { start: new Date(0), end: now };
  }
}

function getPreviousPeriodRange(period: Period): { start: Date; end: Date } | null {
  const now = new Date();
  const kstOffset = 9 * 60 * 60 * 1000;
  const kstNow = new Date(now.getTime() + kstOffset);
  const kstToday = new Date(kstNow.getFullYear(), kstNow.getMonth(), kstNow.getDate());

  switch (period) {
    case "daily": {
      const yesterdayStart = new Date(kstToday.getTime() - 86400000 - kstOffset);
      const yesterdayEnd = new Date(kstToday.getTime() - 1 - kstOffset);
      return { start: yesterdayStart, end: yesterdayEnd };
    }
    case "weekly": {
      const day = kstToday.getDay();
      const mondayOffset = day === 0 ? 6 : day - 1;
      const thisMonday = new Date(kstToday.getTime() - mondayOffset * 86400000);
      const prevMondayStart = new Date(thisMonday.getTime() - 7 * 86400000 - kstOffset);
      const prevSundayEnd = new Date(thisMonday.getTime() - 1 - kstOffset);
      return { start: prevMondayStart, end: prevSundayEnd };
    }
    case "monthly": {
      const prevMonthEnd = new Date(kstNow.getFullYear(), kstNow.getMonth(), 0);
      const prevMonthStart = new Date(prevMonthEnd.getFullYear(), prevMonthEnd.getMonth(), 1);
      return {
        start: new Date(prevMonthStart.getTime() - kstOffset),
        end: new Date(prevMonthEnd.getTime() + 86400000 - 1 - kstOffset),
      };
    }
    case "all":
    default:
      return null;
  }
}

function getEmptyAggregate(name: string) {
  return {
    name,
    sessions: 0,
    input_tokens: 0,
    output_tokens: 0,
    cache_creation_tokens: 0,
    cache_read_tokens: 0,
    estimated_cost: 0,
  };
}

export async function getLeaderboardPayload(periodParam: string = "all"): Promise<LeaderboardPayload> {
  const period = normalizePeriod(periodParam);
  const { start, end } = getPeriodRange(period);
  const admin = createAdminClient();
  const aprilFools = isAprilFools();

  const { data: allUsers, error: usersError } = await admin
    .from("users")
    .select("id, name");

  if (usersError) {
    throw new Error(usersError.message);
  }

  const usage = await fetchUsageRows(admin, {
    start: start.toISOString(),
    end: end.toISOString(),
    includeNames: true,
  });

  const currentUserMap = aggregateUsers(usage.rows);

  for (const user of allUsers || []) {
    if (!currentUserMap.has(user.id)) {
      currentUserMap.set(user.id, getEmptyAggregate(user.name));
    }
  }

  const prevRange = getPreviousPeriodRange(period);
  const prevRankMap = new Map<string, number>();

  if (prevRange) {
    const { rows: prevData } = await fetchUsageRows(admin, {
      start: prevRange.start.toISOString(),
      end: prevRange.end.toISOString(),
      includeNames: true,
    });

    const prevUserMap = aggregateUsers(prevData);

    for (const user of allUsers || []) {
      if (!prevUserMap.has(user.id)) {
        prevUserMap.set(user.id, getEmptyAggregate(user.name));
      }
    }

    const prevSorted = Array.from(prevUserMap.entries())
      .map(([userId, data]) => ({
        userId,
        total: sumTokens(data),
      }))
      .filter((entry) => entry.total > 0)
      .sort((a, b) => b.total - a.total || a.userId.localeCompare(b.userId));

    prevSorted.forEach((entry, index) => {
      prevRankMap.set(entry.userId, index + 1);
    });
  }

  const cumulativeMap = new Map<string, number>();
  if (period !== "all") {
    const { rows: allData } = await fetchUsageRows(admin);
    for (const row of allData) {
      const prev = cumulativeMap.get(row.user_id) || 0;
      cumulativeMap.set(row.user_id, prev + sumTokens(row));
    }
  }

  const eventVisible = isEventVisible();
  const baselineMap = new Map<string, number>();
  const aprilMap = new Map<string, number>();
  const userCreatedAtMap = new Map<string, string>();

  if (eventVisible) {
    const { data: usersWithDates, error: usersWithDatesError } = await admin
      .from("users")
      .select("id, created_at");

    if (usersWithDatesError) {
      throw new Error(usersWithDatesError.message);
    }

    for (const user of usersWithDates || []) {
      userCreatedAtMap.set(user.id, user.created_at);
    }

    const eventStartUTC = new Date(EVENT_CONFIG.eventStart);
    const { rows: baselineData } = await fetchUsageRows(admin, {
      end: eventStartUTC.toISOString(),
      endExclusive: true,
    });
    for (const row of baselineData) {
      const prev = baselineMap.get(row.user_id) || 0;
      baselineMap.set(row.user_id, prev + sumTokens(row));
    }

    const eventEndUTC = new Date(EVENT_CONFIG.eventEnd);
    const { rows: aprilData } = await fetchUsageRows(admin, {
      start: eventStartUTC.toISOString(),
      end: eventEndUTC.toISOString(),
    });
    for (const row of aprilData) {
      const prev = aprilMap.get(row.user_id) || 0;
      aprilMap.set(row.user_id, prev + sumTokens(row));
    }
  }

  const leaderboard = Array.from(currentUserMap.entries())
    .map(([userId, data]) => ({
      user_id: userId,
      ...data,
      total_tokens: sumTokens(data),
    }))
    .sort((a, b) => {
      const direction = aprilFools ? a.total_tokens - b.total_tokens : b.total_tokens - a.total_tokens;
      return direction || a.user_id.localeCompare(b.user_id);
    })
    .map((entry, index) => {
      const currentRank = index + 1;
      const prevRank = prevRankMap.get(entry.user_id);
      const rank_change = prevRange === null ? null : (prevRank ? prevRank - currentRank : null);
      const cumulative_tokens = period === "all" ? entry.total_tokens : (cumulativeMap.get(entry.user_id) || 0);
      const event = eventVisible
        ? calculateEventStatus(
            userCreatedAtMap.get(entry.user_id) || "2020-01-01",
            baselineMap.get(entry.user_id) || 0,
            cumulative_tokens,
            aprilMap.get(entry.user_id) || 0
          )
        : null;

      return { ...entry, rank_change, cumulative_tokens, event };
    });

  return {
    leaderboard,
    period,
    last_updated: usage.lastUpdated,
    event_active: eventVisible,
    april_fools: aprilFools,
  };
}
