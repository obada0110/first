import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { getSettings, parseLines } from "@/lib/settings";

export const dynamic = "force-dynamic";

const TITLES: Record<string, { title: string; key: string }> = {
  privacy: { title: "سياسة الخصوصية", key: "policies.privacy" },
  terms: { title: "شروط الاستخدام", key: "policies.terms" },
  refund: { title: "سياسة الاسترداد", key: "policies.refund" },
};

export async function generateMetadata({ params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  return { title: TITLES[type]?.title ?? "السياسات" };
}

export default async function PolicyPage({ params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  const policy = TITLES[type];
  if (!policy) notFound();

  const settings = await getSettings();
  const paragraphs = parseLines(settings[policy.key]);

  return (
    <>
      <SiteHeader brandName={settings["brand.name"]} tagline={settings["brand.tagline"]} />
      <main className="px-5 py-20">
        <article className="box-pop mx-auto max-w-3xl rounded-[32px] border border-line bg-surface p-8 md:p-12">
          <h1 className="text-3xl font-bold">{policy.title}</h1>
          <div className="mt-8 space-y-5 text-base leading-8 text-ink/80">
            {paragraphs.length === 0 ? (
              <p className="text-muted">لم يُضَف محتوى هذه السياسة بعد.</p>
            ) : (
              paragraphs.map((p, i) => <p key={i}>{p}</p>)
            )}
          </div>
        </article>
      </main>
      <SiteFooter brandName={settings["brand.name"]} ownerName={settings["brand.owner"]} supportEmail={settings["brand.supportEmail"]} supportUrl={settings["brand.supportUrl"]} />
    </>
  );
}
