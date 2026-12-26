import type { Metadata } from "next";
import { getSetting } from "@/lib/settings";
import { SiteShell } from "@/components/site/SiteShell";
import { PolicyBody } from "@/components/site/PolicyBody";

export async function generateMetadata(): Promise<Metadata> {
  const p = await getSetting("policies");
  return { title: p.privacy.title };
}

export default async function Page() {
  const p = await getSetting("policies");
  return (
    <SiteShell nav={false}>
      <PolicyBody policy={p.privacy} />
    </SiteShell>
  );
}
