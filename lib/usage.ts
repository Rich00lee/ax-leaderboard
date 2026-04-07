import { calculateCost, calculateTotalTokens } from "@/lib/pricing";
import { createAdminClient } from "@/lib/supabase/admin";

type AdminClient = ReturnType<typeof createAdminClient>;
const EXCLUDE_LEGACY_CODEX_USAGE_LOGS = process.env.EXCLUDE_LEGACY_CODEX_USAGE_LOGS === "1";

type JoinedUser = { name: string } | { name: string }[] | null;

export interface UsageRow {
  user_id: string;
  session_id: string;
  model: string;
  input_tokens: number;
  output_tokens: number;
  cache_creation_tokens: number;
  cache_read_tokens: number;
  recorded_at?: string | null;
  created_at?: string | null;
  users?: JoinedUser;
}

export interface UsageQueryOptions {
  start?: string;
  end?: string;
  endExclusive?: boolean;
  userId?: string;
  includeNames?: boolean;
}

export interface UsageQueryResult {
  rows: UsageRow[];
  lastUpdated: string | null;
}

export interface UserUsageAggregate {
  name: string;
  sessions: number;
  input_tokens: number;
  output_tokens: number;
  cache_creation_tokens: number;
  cache_read_tokens: number;
  estimated_cost: number;
}

type QueryError = { message: string; code?: string } | null;

function isMissingUsageEventsTable(error: QueryError): boolean {
  return Boolean(
    error &&
    (error.code === "42P01" ||
      error.message.includes("usage_events") ||
      error.message.includes("relation") ||
      error.message.includes("does not exist"))
  );
}

function getUserName(users?: JoinedUser): string {
  if (!users) return "Unknown";
  return Array.isArray(users) ? (users[0]?.name || "Unknown") : users.name;
}

function buildUsageLogsQuery(admin: AdminClient, options: UsageQueryOptions) {
  const select = options.includeNames
    ? `
      user_id,
      users!inner(name),
      session_id,
      model,
      input_tokens,
      output_tokens,
      cache_creation_tokens,
      cache_read_tokens,
      recorded_at,
      created_at
    `
    : `
      user_id,
      session_id,
      model,
      input_tokens,
      output_tokens,
      cache_creation_tokens,
      cache_read_tokens,
      recorded_at,
      created_at
    `;

  let query = admin
    .from("usage_logs")
    .select(select)
    .limit(100000);

  if (EXCLUDE_LEGACY_CODEX_USAGE_LOGS) query = query.neq("model", "codex");
  if (options.userId) query = query.eq("user_id", options.userId);
  if (options.start) query = query.gte("recorded_at", options.start);
  if (options.end) {
    query = options.endExclusive
      ? query.lt("recorded_at", options.end)
      : query.lte("recorded_at", options.end);
  }

  return query;
}

function buildUsageEventsQuery(admin: AdminClient, options: UsageQueryOptions) {
  const select = options.includeNames
    ? `
      user_id,
      users!inner(name),
      session_id,
      model,
      input_tokens,
      output_tokens,
      cache_creation_tokens,
      cache_read_tokens,
      recorded_at,
      created_at
    `
    : `
      user_id,
      session_id,
      model,
      input_tokens,
      output_tokens,
      cache_creation_tokens,
      cache_read_tokens,
      recorded_at,
      created_at
    `;

  let query = admin
    .from("usage_events")
    .select(select)
    .limit(100000);

  if (options.userId) query = query.eq("user_id", options.userId);
  if (options.start) query = query.gte("recorded_at", options.start);
  if (options.end) {
    query = options.endExclusive
      ? query.lt("recorded_at", options.end)
      : query.lte("recorded_at", options.end);
  }

  return query;
}

export async function fetchUsageRows(
  admin: AdminClient,
  options: UsageQueryOptions = {}
): Promise<UsageQueryResult> {
  const [logsResult, eventsResult] = await Promise.all([
    buildUsageLogsQuery(admin, options),
    buildUsageEventsQuery(admin, options),
  ]);

  if (logsResult.error) {
    throw new Error(logsResult.error.message);
  }

  if (eventsResult.error && !isMissingUsageEventsTable(eventsResult.error)) {
    throw new Error(eventsResult.error.message);
  }

  const logRows = (logsResult.data || []) as unknown as UsageRow[];
  const eventRows = (eventsResult.data || []) as unknown as UsageRow[];
  const rows = [...logRows, ...eventRows];

  let lastUpdated: string | null = null;
  for (const row of rows) {
    if (!row.created_at) continue;
    if (!lastUpdated || row.created_at > lastUpdated) {
      lastUpdated = row.created_at;
    }
  }

  return { rows, lastUpdated };
}

export function aggregateUsers(rows: UsageRow[]): Map<string, UserUsageAggregate> {
  const aggregates = new Map<string, UserUsageAggregate>();
  const sessionIds = new Map<string, Set<string>>();

  for (const row of rows) {
    const userId = row.user_id;
    const existing = aggregates.get(userId) || {
      name: getUserName(row.users),
      sessions: 0,
      input_tokens: 0,
      output_tokens: 0,
      cache_creation_tokens: 0,
      cache_read_tokens: 0,
      estimated_cost: 0,
    };

    existing.input_tokens += row.input_tokens || 0;
    existing.output_tokens += row.output_tokens || 0;
    existing.cache_creation_tokens += row.cache_creation_tokens || 0;
    existing.cache_read_tokens += row.cache_read_tokens || 0;
    existing.estimated_cost += calculateCost({
      model: row.model || "unknown",
      input_tokens: row.input_tokens || 0,
      output_tokens: row.output_tokens || 0,
      cache_creation_tokens: row.cache_creation_tokens || 0,
      cache_read_tokens: row.cache_read_tokens || 0,
    });

    aggregates.set(userId, existing);

    if (!sessionIds.has(userId)) {
      sessionIds.set(userId, new Set());
    }
    sessionIds.get(userId)!.add(row.session_id);
    existing.sessions = sessionIds.get(userId)!.size;
  }

  return aggregates;
}

export function sumTokens(row: Pick<UsageRow, "input_tokens" | "output_tokens" | "cache_creation_tokens" | "cache_read_tokens">): number {
  return calculateTotalTokens({
    input_tokens: row.input_tokens || 0,
    output_tokens: row.output_tokens || 0,
    cache_creation_tokens: row.cache_creation_tokens || 0,
    cache_read_tokens: row.cache_read_tokens || 0,
  });
}
