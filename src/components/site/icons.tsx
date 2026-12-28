import {
  BookOpen,
  Bot,
  CircleHelp,
  Clapperboard,
  FileText,
  FolderOpen,
  Layers,
  Lightbulb,
  Mic,
  MessageCircle,
  Mail,
  Play,
  Sparkles,
  Timer,
  Wrench,
  Link2Off,
  LayoutList,
  TextCursorInput,
  FileQuestion,
  ShieldCheck,
  RotateCcw,
  Download,
  Lock,
  Check,
  ChevronLeft,
  ChevronRight,
  Users,
  type LucideIcon,
} from "lucide-react";

export const KIND_ICON: Record<string, LucideIcon> = {
  prompt: Sparkles,
  template: Layers,
  workfile: FolderOpen,
  guide: BookOpen,
  example: Clapperboard,
};

export const PROBLEM_ICONS: LucideIcon[] = [FileQuestion, LayoutList, TextCursorInput, Timer, Link2Off];
export const HOW_ICONS: LucideIcon[] = [Lightbulb, FolderOpen, Bot, Mic, Clapperboard];
export const REQUIREMENT_ICONS: LucideIcon[] = [Bot, Mic, Wrench];
export const AUDIENCE_ICONS: LucideIcon[] = [Users, Play, Sparkles, Check, Clapperboard];

export {
  BookOpen,
  Bot,
  CircleHelp,
  Clapperboard,
  FileText,
  FolderOpen,
  Layers,
  Lightbulb,
  Mic,
  MessageCircle,
  Mail,
  Play,
  Sparkles,
  Timer,
  Wrench,
  ShieldCheck,
  RotateCcw,
  Download,
  Lock,
  Check,
  ChevronLeft,
  ChevronRight,
  Users,
};
