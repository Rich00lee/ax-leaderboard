import { NextRequest, NextResponse } from "next/server";
import { getLeaderboardPayload } from "@/lib/leaderboard-data";

export async function GET(request: NextRequest) {
  try {
    const payload = await getLeaderboardPayload(request.nextUrl.searchParams.get("period") || "all");
    const leaderboard = payload.leaderboard.map((entry) => ({
      name: entry.name,
      sessions: entry.sessions,
      input_tokens: entry.input_tokens,
      output_tokens: entry.output_tokens,
      cache_creation_tokens: entry.cache_creation_tokens,
      cache_read_tokens: entry.cache_read_tokens,
      total_tokens: entry.total_tokens,
      estimated_cost: entry.estimated_cost,
      rank_change: entry.rank_change,
      cumulative_tokens: entry.cumulative_tokens,
      event: entry.event,
    }));

    return NextResponse.json({ ...payload, leaderboard });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Usage query failed" },
      { status: 500 }
    );
  }
}
