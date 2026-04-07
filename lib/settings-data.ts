import { createAdminClient } from "@/lib/supabase/admin";

interface AuthIdentity {
  id: string;
  email?: string | null;
}

export interface CollectorKeyState {
  apiKey: string | null;
  pendingMigration: boolean;
}

export async function getCollectorKeyState(
  user: AuthIdentity,
  options: { autoGenerate?: boolean } = {}
): Promise<CollectorKeyState> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("users")
    .select("id, api_key, api_key_hash")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (data?.api_key) {
    return { apiKey: data.api_key, pendingMigration: false };
  }

  if (data?.api_key_hash) {
    return { apiKey: null, pendingMigration: true };
  }

  if (!options.autoGenerate) {
    return { apiKey: null, pendingMigration: false };
  }

  const apiKey = `lb_${crypto.randomUUID().replace(/-/g, "")}`;
  let upsertError;

  if (data?.id) {
    ({ error: upsertError } = await admin
      .from("users")
      .update({ api_key: apiKey })
      .eq("id", user.id));
  } else {
    ({ error: upsertError } = await admin
      .from("users")
      .insert({
        id: user.id,
        name: user.email?.split("@")[0] || "Unknown",
        email: user.email || "",
        api_key: apiKey,
      }));
  }

  if (upsertError) {
    throw new Error(upsertError.message);
  }

  return { apiKey, pendingMigration: false };
}
