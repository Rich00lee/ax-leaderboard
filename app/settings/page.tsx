import { headers } from "next/headers";
import { redirect } from "next/navigation";
import SettingsClient from "@/components/SettingsClient";
import { getCollectorKeyState } from "@/lib/settings-data";
import { createClient } from "@/lib/supabase/server";

async function getServiceUrl() {
  const headerStore = await headers();
  const protocol = headerStore.get("x-forwarded-proto") || "http";
  const host = headerStore.get("x-forwarded-host") || headerStore.get("host") || "";
  return host ? `${protocol}://${host}` : "";
}

export default async function SettingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [keyState, serviceUrl] = await Promise.all([
    getCollectorKeyState({ id: user.id, email: user.email }, { autoGenerate: true }),
    getServiceUrl(),
  ]);

  return (
    <SettingsClient
      initialApiKey={keyState.apiKey}
      initialPendingMigration={keyState.pendingMigration}
      serviceUrl={serviceUrl}
    />
  );
}
