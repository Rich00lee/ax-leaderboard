import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { NextRequest, NextResponse } from "next/server";
import { getProfileData } from "@/lib/profile-data";

// 현재 사용자 프로필 조회
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const profile = await getProfileData({ id: user.id, email: user.email });
  return NextResponse.json(profile);
}

// 이름 변경
export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { name } = await request.json();

  if (!name || typeof name !== "string" || name.trim().length === 0) {
    return NextResponse.json({ error: "이름을 입력해주세요" }, { status: 400 });
  }

  const trimmedName = name.trim().slice(0, 20);

  const admin = createAdminClient();
  const { error } = await admin
    .from("users")
    .update({ name: trimmedName })
    .eq("id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, name: trimmedName });
}

// 회원 탈퇴
export async function DELETE() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();

  // 1. Auth 삭제 (가장 실패 확률 높으므로 먼저 — 실패 시 아무것도 안 건드린 상태)
  const { error: authError } = await admin.auth.admin.deleteUser(user.id);
  if (authError) {
    return NextResponse.json({ error: "계정 삭제에 실패했습니다" }, { status: 500 });
  }

  // 2. usage_logs 삭제
  await admin.from("usage_logs").delete().eq("user_id", user.id);
  await admin.from("usage_events").delete().eq("user_id", user.id);

  // 3. users 삭제
  await admin.from("users").delete().eq("id", user.id);

  return NextResponse.json({ success: true });
}
