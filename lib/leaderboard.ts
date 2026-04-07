import type { EventStatus } from "@/lib/event";

export type Period = "daily" | "weekly" | "monthly" | "all";

export interface LeaderboardEntry {
  user_id: string;
  name: string;
  sessions: number;
  input_tokens: number;
  output_tokens: number;
  cache_creation_tokens: number;
  cache_read_tokens: number;
  total_tokens: number;
  estimated_cost: number;
  rank_change: number | null;
  cumulative_tokens: number;
  event: EventStatus | null;
}
