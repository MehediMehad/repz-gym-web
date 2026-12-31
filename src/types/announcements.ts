export type AnnouncementPriority = 'INFO' | 'IMPORTANT' | 'EVENT';

export interface AnnouncementItem {
  id: string;
  title: string;
  message: string;
  priority: AnnouncementPriority;
  isPinned: boolean;
  showOnOverview: boolean;
  isActive: boolean;
  publishedAt: string;
  expiresAt: string | null;
  createdBy: {
    id: string;
    fullName: string;
    role: string;
  };
}
