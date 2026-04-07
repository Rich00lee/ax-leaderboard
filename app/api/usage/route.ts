import { createAdminClient } from "@/lib/supabase/admin";
import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";

interface SessionData {
  session_id: string;
  model: string;
  input_tokens: number;
  output_tokens: number;
  cache_creation_tokens: number;
  cache_read_tokens: number;
  recorded_at: string;
}

interface UsageEventData {
  source: string;
  session_id: string;
  event_key: string;
  model: string;
  input_tokens: number;
  output_tokens: number;
  cache_creation_tokens: number;
  cache_read_tokens: number;
  recorded_at: string;
}

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Missing API key" }, { status: 401 });
  }

  const apiKey = authHeader.slice(7);

  const supabase = createAdminClient();

  // 1차: 평문 키로 조회 (신규 방식)
  let { data: user } = await supabase
    .from("users")
    .select("id, api_key")
    .eq("api_key", apiKey)
    .single();

  // 2차: 해시로 조회 (기존 사용자 하위호환) + 평문 자동 저장
  if (!user) {
    const apiKeyHash = createHash("sha256").update(apiKey).digest("hex");
    const { data: legacyUser } = await supabase
      .from("users")
      .select("id")
      .eq("api_key_hash", apiKeyHash)
      .single();

    if (legacyUser) {
      // 평문 키 저장 (마이그레이션) — 다음부터는 1차에서 바로 조회됨
      await supabase
        .from("users")
        .update({ api_key: apiKey })
        .eq("id", legacyUser.id);
      user = { ...legacyUser, api_key: apiKey };
    }
  }

  if (!user) {
    return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
  }

  const body = await request.json();
  const sessions: SessionData[] = Array.isArray(body.sessions) ? body.sessions : [];
  const events: UsageEventData[] = Array.isArray(body.events) ? body.events : [];

  if (sessions.length === 0 && events.length === 0) {
    return NextResponse.json({ error: "No usage payload provided" }, { status: 400 });
  }

  const rows = sessions.map((s) => ({
    user_id: user.id,
    session_id: s.session_id,
    model: s.model || "unknown",
    input_tokens: s.input_tokens || 0,
    output_tokens: s.output_tokens || 0,
    cache_creation_tokens: s.cache_creation_tokens || 0,
    cache_read_tokens: s.cache_read_tokens || 0,
    recorded_at: s.recorded_at,
  }));

  if (rows.length > 0) {
    const { error: insertError } = await supabase
      .from("usage_logs")
      .upsert(rows, { onConflict: "user_id,session_id" });

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }
  }

  const eventRows = events.map((event) => ({
    user_id: user.id,
    source: event.source || "codex",
    session_id: event.session_id,
    event_key: event.event_key,
    model: event.model || "codex",
    input_tokens: event.input_tokens || 0,
    output_tokens: event.output_tokens || 0,
    cache_creation_tokens: event.cache_creation_tokens || 0,
    cache_read_tokens: event.cache_read_tokens || 0,
    recorded_at: event.recorded_at,
  }));

  if (eventRows.length > 0) {
    const { error: eventInsertError } = await supabase
      .from("usage_events")
      .upsert(eventRows, { onConflict: "user_id,source,session_id,event_key" });

    if (eventInsertError) {
      return NextResponse.json({ error: eventInsertError.message }, { status: 500 });
    }
  }

  return NextResponse.json({
    success: true,
    sessions_count: rows.length,
    events_count: eventRows.length,
  });
}
