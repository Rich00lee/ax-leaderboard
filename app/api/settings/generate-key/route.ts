import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextRequest, NextResponse } from "next/server";
import { getCollectorKeyState } from "@/lib/settings-data";

// 기존 키 조회 (평문 반환)
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const state = await getCollectorKeyState({ id: user.id, email: user.email });
  return NextResponse.json(state);
}

// 키 생성/재생성
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { apiKey } = await request.json();

  const admin = createAdminClient();

  // 기존 사용자 확인 — 프로필 이름 덮어쓰기 방지
  const { data: existingUser } = await admin
    .from("users")
    .select("id")
    .eq("id", user.id)
    .single();

  let error;
  if (existingUser) {
    // 기존 사용자: api_key만 업데이트
    ({ error } = await admin
      .from("users")
      .update({ api_key: apiKey })
      .eq("id", user.id));
  } else {
    // 신규 사용자: 전체 정보 삽입
    ({ error } = await admin
      .from("users")
      .insert({
        id: user.id,
        name: user.email?.split("@")[0] || "Unknown",
        email: user.email!,
        api_key: apiKey,
      }));
  }

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
