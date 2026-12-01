import {
  BookOpen,
  CalendarDays,
  Compass,
  Eye,
  FolderKanban,
  Hash,
  Heart,
  Hourglass,
  Inbox,
  Sparkles,
  Target,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { SectionKind } from "@/lib/gtd/types";

// Icône associée à chaque type de section GTD.
export const SECTION_ICONS: Record<SectionKind, LucideIcon> = {
  inbox: Inbox,
  next: Zap,
  projects: FolderKanban,
  waiting: Hourglass,
  calendar: CalendarDays,
  someday: Sparkles,
  areas: Compass,
  goals: Target,
  vision: Eye,
  purpose: Heart,
  method: BookOpen,
  custom: Hash,
};
