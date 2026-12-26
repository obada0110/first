import { Clapperboard } from "lucide-react";
import { getSetting } from "@/lib/settings";

export const metadata = { title: "لوحة التحكم", robots: { index: false, follow: false } };

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const site = await getSetting("site");
  return (
    <div className="grid min-h-dvh place-items-center bg-ink px-4 py-10 text-ink">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-center gap-2 text-white">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10"><Clapperboard className="h-5 w-5" /></span>
          <span className="font-heading text-lg font-black">{site.name}</span>
        </div>
        <div className="card p-7 sm:p-8">{children}</div>
      </div>
    </div>
  );
}
