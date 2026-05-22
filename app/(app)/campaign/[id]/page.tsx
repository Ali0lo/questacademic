import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/layout/AppShell";
import QuestChain from "@/components/rpg/QuestChain";
import CampaignHeader from "@/components/rpg/CampaignHeader";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function CampaignPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: campaign }, { data: quests }, { data: profile }] = await Promise.all([
    supabase
      .from("campaigns")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .single(),
    supabase
      .from("quests")
      .select("*")
      .eq("campaign_id", id)
      .order("order_index", { ascending: true }),
    supabase.from("profiles").select("*").eq("id", user.id).single(),
  ]);

  if (!campaign) notFound();

  return (
    <AppShell profile={profile}>
      <div className="max-w-3xl mx-auto px-4 py-10">
        <CampaignHeader campaign={campaign} />
        <QuestChain
          quests={quests ?? []}
          campaignId={id}
          userId={user.id}
        />
      </div>
    </AppShell>
  );
}
