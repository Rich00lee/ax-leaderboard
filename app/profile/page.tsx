import { redirect } from "next/navigation";
import ProfileClient from "@/components/ProfileClient";
import { getProfileData } from "@/lib/profile-data";
import { createClient } from "@/lib/supabase/server";

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const profile = await getProfileData({ id: user.id, email: user.email });

  return (
    <ProfileClient
      initialEmail={profile.email}
      initialName={profile.name}
      initialStats={profile.stats}
    />
  );
}
