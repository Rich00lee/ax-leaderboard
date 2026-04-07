import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { isDomainAllowed, getAllowedDomainsMessage } from "@/lib/config";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      const email = data.user.email || "";

      if (!isDomainAllowed(email)) {
        await supabase.auth.signOut();
        const msg = getAllowedDomainsMessage() || "이 계정은 사용할 수 없습니다.";
        return NextResponse.redirect(
          `${origin}/login?error=${encodeURIComponent(msg)}`
        );
      }

      return NextResponse.redirect(origin);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent("로그인에 실패했습니다.")}`);
}
