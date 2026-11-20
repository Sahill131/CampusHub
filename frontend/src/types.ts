export type UserRole = "student" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  department: string;
  year: string;
  role: UserRole;
  active: boolean;
  createdAt?: string;
}

export interface Announcement {
  _id: string;
  title: string;
  body: string;
  category: "Campus" | "Academic" | "Events";
  author?: { name: string } | null;
  createdAt: string;
}

export interface AnnouncementFeed {
  announcements: Announcement[];
  savedAnnouncementIds: string[];
}

export interface AdminSummary {
  totalStudents: number;
  activeStudents: number;
  announcementCount: number;
  departments: Array<{ name: string; count: number }>;
}

export interface RegistrationForm {
  name: string;
  email: string;
  password: string;
  department: string;
  year: string;
}

export interface AnnouncementDraft {
  title: string;
  body: string;
  category: Announcement["category"];
}
