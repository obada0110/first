import { Bot, Check, FileText, Film, Lightbulb, Mic } from "lucide-react";

/**
 * تصميم بصري (CSS فقط، بلا صور خارجية) يوضح فكرة المنتج:
 * فكرة ← سيناريو ← مشاهد ← صوت ← فيديو نهائي.
 */
export function StudioMockup() {
  const scenes = [
    { label: "المشهد 1", cls: "from-sky-400 to-indigo-500" },
    { label: "المشهد 2", cls: "from-amber-300 to-orange-500" },
    { label: "المشهد 3", cls: "from-emerald-300 to-teal-500" },
    { label: "المشهد 4", cls: "from-fuchsia-400 to-purple-600" },
  ];
  return (
    <div className="relative mx-auto w-full max-w-md lg:max-w-none" aria-hidden="true">
      <div className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-gradient-to-tr from-brand-200/60 via-transparent to-glow-soft/60 blur-2xl" />
      <div className="animate-float rounded-3xl border border-white/10 bg-ink p-4 text-white shadow-[0_40px_80px_-30px_rgba(15,17,21,.6)] sm:p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-300/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
          </div>
          <span className="text-xs font-semibold text-white/50">سير العمل · فيديو جديد</span>
        </div>

        <div className="rounded-2xl bg-white/5 p-3">
          <div className="flex items-center gap-2 text-sm">
            <Lightbulb className="h-4 w-4 text-glow" />
            <span className="text-white/60">الفكرة:</span>
            <span className="font-bold">كيف يُبنى الجسر المعلّق؟</span>
          </div>
        </div>

        <ul className="mt-3 space-y-2">
          <Row icon={<FileText className="h-4 w-4" />} title="السيناريو" by="Claude" state="done" />
          <Row icon={<Bot className="h-4 w-4" />} title="تقسيم المشاهد وإعداد الإنتاج" by="Claude" state="done" />
          <Row icon={<Mic className="h-4 w-4" />} title="التعليق الصوتي" by="ElevenLabs · أنت" state="active" />
          <Row icon={<Film className="h-4 w-4" />} title="الفيديو النهائي" by="MP4" state="pending" />
        </ul>

        <div className="mt-4 grid grid-cols-4 gap-2">
          {scenes.map((s) => (
            <div key={s.label} className={`relative aspect-[4/3] overflow-hidden rounded-xl bg-gradient-to-br ${s.cls}`}>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/50 to-transparent px-1.5 py-1 text-[10px] font-semibold">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div className="h-full animate-progress rounded-full bg-gradient-to-l from-brand-400 to-glow" />
        </div>
      </div>

      <div className="absolute -bottom-5 -start-3 hidden rounded-2xl border border-paper-line bg-white px-4 py-3 shadow-card sm:block">
        <div className="text-[11px] font-semibold text-ink-muted">من الفكرة إلى</div>
        <div className="font-heading text-base font-black">فيديو جاهز للنشر</div>
      </div>
    </div>
  );
}

function Row({ icon, title, by, state }: { icon: React.ReactNode; title: string; by: string; state: "done" | "active" | "pending" }) {
  return (
    <li className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${state === "active" ? "bg-white/10 ring-1 ring-white/15" : "bg-white/[.03]"}`}>
      <span className={`grid h-8 w-8 place-items-center rounded-lg ${state === "done" ? "bg-emerald-400/20 text-emerald-300" : state === "active" ? "bg-glow/20 text-glow" : "bg-white/10 text-white/40"}`}>
        {state === "done" ? <Check className="h-4 w-4" /> : icon}
      </span>
      <span className="flex-1 font-semibold">{title}</span>
      {state === "active" ? (
        <span className="flex h-5 items-end gap-0.5">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className="block w-1 origin-bottom animate-wave rounded-full bg-glow" style={{ height: 20, animationDelay: `${i * 0.12}s` }} />
          ))}
        </span>
      ) : (
        <span className="text-xs text-white/50">{by}</span>
      )}
    </li>
  );
}
