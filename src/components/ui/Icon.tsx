import {
  Lightbulb, FolderOpen, Bot, Mic, Video, Users, Youtube, Sparkles, GraduationCap, BookOpen, Layers, Check, Clock, ShieldCheck,
  FileText, LayoutTemplate, Wand2, Film, MessageSquareText, Download, Star, Target, type LucideProps,
} from "lucide-react";
import type { IconName } from "@/lib/settings/schema";

const MAP: Record<IconName, React.ComponentType<LucideProps>> = {
  lightbulb: Lightbulb,
  folder: FolderOpen,
  bot: Bot,
  mic: Mic,
  video: Video,
  users: Users,
  youtube: Youtube,
  sparkles: Sparkles,
  graduation: GraduationCap,
  book: BookOpen,
  layers: Layers,
  check: Check,
  clock: Clock,
  shield: ShieldCheck,
  file: FileText,
  template: LayoutTemplate,
  wand: Wand2,
  film: Film,
  message: MessageSquareText,
  download: Download,
  star: Star,
  target: Target,
};

export const ICON_LABELS: Record<IconName, string> = {
  lightbulb: "فكرة",
  folder: "مجلد",
  bot: "روبوت",
  mic: "ميكروفون",
  video: "فيديو",
  users: "أشخاص",
  youtube: "يوتيوب",
  sparkles: "لمعان",
  graduation: "تعلّم",
  book: "كتاب",
  layers: "طبقات",
  check: "صح",
  clock: "ساعة",
  shield: "درع",
  file: "ملف",
  template: "قالب",
  wand: "عصا سحرية",
  film: "فيلم",
  message: "رسالة",
  download: "تحميل",
  star: "نجمة",
  target: "هدف",
};

export function Icon({ name, ...props }: { name: IconName | string } & LucideProps) {
  const C = MAP[name as IconName] ?? Check;
  return <C aria-hidden="true" {...props} />;
}
