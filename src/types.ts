export type StreamWatchTeam = 'Chemical Action Team' | 'Biological Action Team' | 'Bacterial Action Team';

export type SamplingStatus = 'completed' | 'due_soon' | 'overdue' | 'not_scheduled';

export interface WatershedSite {
  id: string; // e.g. "SB1", "128", "AC1"
  name: string; // e.g. "Stony Brook at Rt 206"
  waterbody: string; // e.g. "Stony Brook", "Millstone River"
  team: StreamWatchTeam;
  frequency: string; // e.g. "Monthly (3rd Weekend)", "Spring 6-Week Window", "Summer 5-Week Session"
  status: SamplingStatus;
  lastSampledDate: string | null; // ISO YYYY-MM-DD or formatted string
  nextDueDate: string; // e.g. "2026-03-21", "2026-04-18"
  assignedVolunteerLead: string; // First name or ID e.g. "Sarah M.", "David K." (no email/phone)
  notes?: string;
  subteam?: 'Hanna Meter' | 'LaMotte Wet Chemistry' | 'Macroinvertebrates' | 'E. coli Bacteria';
}

export interface EquipmentAndAccreditation {
  id: string;
  itemOrRole: string; // e.g. "Hanna Multi-Parameter Meter #04", "BAT Field Accreditation"
  team: StreamWatchTeam;
  assignedLead: string;
  status: 'valid' | 'renewal_due' | 'maintenance_required';
  deadline: string; // e.g. "2026-03-16 (Q1 Return)"
  details: string;
}

export interface ForumComment {
  id: string;
  authorName: string; // Privacy: First name or callsign only
  authorRole?: string; // e.g. "BACT Volunteer", "CAT Lead", "Jian (Coordinator)"
  timestamp: string;
  content: string;
}

export interface ForumPost {
  id: string;
  title: string;
  content: string;
  authorName: string; // First name or volunteer handle
  authorTeam: StreamWatchTeam;
  timestamp: string;
  createdAt?: number;
  tags: string[];
  replies: ForumComment[];
  isFlagged?: boolean;
  flagReason?: string;
  isPinned?: boolean;
}

export interface CoordinatorAnnouncement {
  id: string;
  title: string;
  message: string;
  date: string;
  createdAt?: number;
  priority: 'normal' | 'urgent';
  author: string; // e.g. "Jian Smith, StreamWatch Coordinator"
  active: boolean;
}

export type ActiveModule = 'tracking' | 'forum' | 'upload' | 'chatbot';

export type SiteContentBlocks = Record<string, string>;

export interface DeveloperSession {
  isLoggedIn: boolean;
  developerName: string;
  isEditingEnabled: boolean;
}
